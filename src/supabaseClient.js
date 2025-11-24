// Lightweight compatibility shim to replace Supabase client calls with
// backend REST endpoints and a Socket.io connection. This implements
// only the subset of the Supabase API used by the frontend.

import { io as ioClient } from 'socket.io-client'

const API_BASE = import.meta.env.VITE_API_URL || ''

async function fetchJson(path, opts = {}) {
	const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts })
	const text = await res.text()
	try { return { ok: res.ok, status: res.status, body: text ? JSON.parse(text) : null } } catch { return { ok: res.ok, status: res.status, body: text } }
}

// Simple auth wrapper
const auth = {
	async getUser() {
		const r = await fetchJson('/api/auth/me', { method: 'GET' })
		if (!r.ok) return { data: { user: null }, error: { message: r.body?.error || 'Unauthorized' } }
		return { data: { user: r.body.user }, error: null }
	},
	async getSession() {
		const user = await auth.getUser()
		return { data: { session: user.data.user ? { user: user.data.user } : null } }
	},
	async signInWithPassword({ email, password }) {
		const r = await fetchJson('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
		if (!r.ok) return { error: { message: r.body?.error || 'Login failed' } }
		return { error: null }
	},
	async signOut() {
		await fetchJson('/api/auth/logout', { method: 'POST' })
		return { error: null }
	},
	// OAuth is not implemented in this backend shim yet.
	async signInWithOAuth() {
		throw new Error('OAuth sign-in not implemented in backend shim')
	},
	// onAuthStateChange: simple polling-based listener (returns { subscription })
	onAuthStateChange(cb) {
		let last = null
		let stopped = false
		const check = async () => {
			if (stopped) return
			const { data: { user } } = await auth.getUser()
			if ((user && !last) || (!user && last) || (user && last && user.id !== last.id)) {
				cb(null, user)
			}
			last = user
			setTimeout(check, 2000)
		}
		check()
		return { data: { subscription: { unsubscribe: () => { stopped = true } } } }
	}
}

// Minimal DB wrapper used by the frontend's patterns
function from(table) {
	const state = { table, columns: '*', filters: {} }

	return {
		select(cols = '*') { state.columns = cols; return this },
		eq(field, value) { state.filters[field] = value; return this },
		async single() {
			// Special-case student queries by user_id -> use /api/auth/me
			if (table.toLowerCase() === 'student' && state.filters['user_id']) {
				const r = await fetchJson('/api/auth/me', { method: 'GET' })
				if (!r.ok) return { data: null, error: r.body }
				return { data: r.body.user, error: null }
			}
			// Generic fallback: call a read endpoint if available
			const q = new URLSearchParams()
			if (state.columns) q.set('select', state.columns)
			Object.entries(state.filters).forEach(([k,v]) => q.set(k, v))
			// Prefer plural API endpoints (server uses plural routes like /api/printers)
			const apiTable = table.endsWith('s') ? table : table + 's'
			const r = await fetchJson(`/api/${apiTable}?${q.toString()}`, { method: 'GET' })
			if (!r.ok) return { data: null, error: r.body }
			return { data: r.body?.[0] ?? null, error: null }
		},
		async maybeSingle() { const res = await this.single(); return res },
		async insert(obj) {
			const r = await fetchJson(`/api/${table}`, { method: 'POST', body: JSON.stringify(obj) })
			if (!r.ok) return { data: null, error: r.body }
			return { data: r.body, error: null }
		},
		async update(obj) {
			// expects id in filters or obj
			const id = state.filters['user_id'] || obj.id || obj.user_id
			const r = await fetchJson(`/api/${table}/${id}`, { method: 'PUT', body: JSON.stringify(obj) })
			if (!r.ok) return { data: null, error: r.body }
			return { data: r.body, error: null }
		}
	}
}

// rpc mapping (only implement what's used)
async function rpc(name, params) {
	if (name === 'get_approved_queue') {
		const r = await fetchJson('/api/admin/print-queue', { method: 'GET' })
		if (!r.ok) return { data: null, error: r.body }
		return { data: r.body.queue, error: null }
	}
	// fallback
	return { data: null, error: { message: 'RPC not implemented: ' + name } }
}

// Simple socket manager
let socket = null
function ensureSocket() {
	if (!socket) {
		const url = import.meta.env.VITE_API_URL || window.location.origin
		socket = ioClient(url, { withCredentials: true })
	}
	return socket
}

function channel(name) {
	const listeners = []
	return {
		on(_event, _filter, cb) { listeners.push(cb); return this },
		subscribe() {
			const s = ensureSocket()
			// listen to print queue events
			s.on('print:job:completed', (d) => listeners.forEach((fn) => fn(d)))
			s.on('print:job:failed', (d) => listeners.forEach((fn) => fn(d)))
			return { name }
		}
	}
}

function removeChannel(ch) {
	// no-op for now; socket remains connected
	return
}

export const supabase = { auth, from, rpc, channel, removeChannel }
// Storage support
supabase.storage = {
	from(bucket) {
		return {
			async upload(filePath, file, opts = {}) {
				try {
					const fd = new FormData()
					fd.append('file', file, (file && file.name) || filePath)
					fd.append('bucket', bucket)
					fd.append('path', filePath)
					const res = await fetch(`${API_BASE}/api/files/upload`, { method: 'POST', body: fd, credentials: 'include' })
					const json = await res.json().catch(() => null)
					if (!res.ok) return { error: json || { message: 'Upload failed' } }
					return { data: json, error: null }
				} catch (err) { return { error: { message: err.message } } }
			},
			async createSignedUrl(filePath, expires) {
				// Our backend serves files publicly under /uploads; return direct URL
				const publicUrl = `${API_BASE}/uploads/${bucket}/${filePath}`.replace(/([^:]\/)\//g, '$1')
				return { data: { signedUrl: publicUrl, signedURL: publicUrl }, error: null }
			},
			async list(prefix = '', opts = {}) {
				try {
					const q = new URLSearchParams()
					q.set('bucket', bucket)
					if (prefix) q.set('prefix', prefix)
					if (opts.search) q.set('search', opts.search)
					if (opts.limit) q.set('limit', String(opts.limit))
					const res = await fetch(`${API_BASE}/api/files/list?${q.toString()}`, { credentials: 'include' })
					const json = await res.json().catch(() => null)
					if (!res.ok) return { error: json }
					return { data: json.files || [], error: null }
				} catch (err) { return { error: { message: err.message } } }
			},
			async download(filePath) {
				try {
					const url = `${API_BASE}${filePath}`
					const r = await fetch(url, { credentials: 'include' })
					if (!r.ok) return { data: null, error: { message: 'Download failed' } }
					const blob = await r.blob()
					return { data: blob, error: null }
				} catch (err) { return { data: null, error: { message: err.message } } }
			}
		}
	}
}