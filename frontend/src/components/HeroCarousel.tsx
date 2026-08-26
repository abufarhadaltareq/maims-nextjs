"use client";

import { useState, useEffect } from "react";
import { BRAND_CONFIG } from "../config/brand.config";

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const images = BRAND_CONFIG.heroImages;

  useEffect(() => {
    if (!images || images.length === 0) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % images.length);
    }, 3000);

    return () => clearInterval(interval); // Equivalent to onBeforeUnmount
  }, [images.length]);

  return (
    <div className="hero-section relative h-[450px] overflow-hidden bg-black flex items-center justify-center text-center px-4" style={{ perspective: "1800px" }}>
      {images.map((image, index) => (
        <div
          key={index}
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out transform-gpu ${
            index === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
          style={{
            backgroundImage: `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), url(${image})`,
            transform: index === currentSlide ? "translateZ(0)" : "translateZ(-10px)",
          }}
        />
      ))}

      <div className="max-w-2xl text-white relative z-20">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight drop-shadow-md">
          {BRAND_CONFIG.heroBannerTitle}
        </h1>
        <p className="text-lg md:text-xl mb-6 opacity-90 drop-shadow-sm">
          {BRAND_CONFIG.heroBannerSubtitle}
        </p>
        <a
          href="#latest-products"
          className="inline-block bg-white text-black font-bold px-6 py-3 rounded shadow hover:bg-gray-100 transition duration-200 transformation active:scale-95"
        >
          Shop Latest Drop
        </a>

        {/* Indicators */}
        <div className="flex justify-center gap-2 mt-8">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                index === currentSlide ? "bg-white scale-125" : "bg-white/40"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}