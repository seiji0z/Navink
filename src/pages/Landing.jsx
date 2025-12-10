import React from "react";
import { Link } from "react-router-dom";

import "../styles/landing.css";
import "../styles/index.css";

import blueU from "../assets/images/blue-u.png";
import greenSaw from "../assets/images/green-saw.png";
import pinkFlower from "../assets/images/pink-flower.png";
import orangeFlower from "../assets/images/orange-flower.png";
import purpleBolt from "../assets/images/purple-bolt.png";
import yellowStar from "../assets/images/yellow-asterisk.png";

function Landing() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-200 to-rose-100 overflow-hidden px-4">
      
      <img
        src={blueU}
        alt="Blue U"
        className="animate-bounce absolute top-[12%] left-[5%] md:left-[14.28%] w-20 md:w-36 rotate-6 opacity-80 md:opacity-100"
      />
      <img
        src={greenSaw}
        alt="Green Saw"
        className="slow-spin-rev absolute top-[40%] right-[5%] md:right-[20%] w-16 md:w-28 -rotate-12 opacity-80 md:opacity-100"
      />
      <img
        src={pinkFlower}
        alt="Pink Flower"
        className="animate-bounce absolute bottom-[10%] right-[5%] md:bottom-[16.66%] md:right-[8.33%] w-14 md:w-20 rotate-3"
      />
      <img
        src={orangeFlower}
        alt="Orange Flower"
        className="slow-spin-rev absolute top-10 right-5 md:right-20 w-16 md:w-24 rotate-12"
      />
      <img
        src={yellowStar}
        alt="Yellow Star"
        className="slow-spin-rev absolute bottom-[40%] left-[5%] md:bottom-1/2 md:left-[3.33%] w-16 md:w-24 rotate-12"
      />
      <img
        src={purpleBolt}
        alt="Purple Bolt"
        className="slow-spin absolute bottom-[5%] left-[10%] md:bottom-[8.33%] md:left-1/4 w-10 md:w-15 -rotate-6"
      />

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center z-10 text-center">
        <div>
          <h1
            className="text-4xl sm:text-5xl md:text-6xl pb-4 md:pb-7 fade-in-up"
            style={{ fontFamily: "Urbanist-Bold, sans-serif" }}
          >
            Nav<span className="text-sky-700">ink</span>
          </h1>
        </div>
        
        <div className="flex flex-col items-center justify-center">
          <h2
            className="text-lg sm:text-xl md:text-2xl fade-in-up fade-in-up-delay mb-2"
            style={{ fontFamily: "Poppins-Bold, sans-serif", color: "#23262D" }}
          >
            Your Vision, Printed.
          </h2>
          <div
            className="flex flex-col items-center justify-center px-4"
            style={{
              fontFamily: "Poppins-Medium, sans-serif",
              color: "#919497ff",
            }}
          >
            <span className="block fade-in-up fade-in-up-delay text-sm sm:text-base">
              Turning imagination into ink, and
            </span>
            <span className="block pb-6 md:pb-7 fade-in-up fade-in-up-delay text-sm sm:text-base">
              concepts into reality.
            </span>
          </div>
        </div>

        <div className="fade-in-delay w-48 md:w-64 bg-sky-700 text-white rounded-full py-2.5 -mb-0.5 font-medium text-base md:text-[1.2rem] hover:bg-sky-800 transition cursor-pointer shadow-lg hover:shadow-xl">
          <Link to="/login" className="block w-full h-full">
            Start Printing
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Landing;