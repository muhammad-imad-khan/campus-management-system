import React from "react";

export function CampusLogo({ className = "w-8 h-8" }) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
    >
      {/* Background circle */}
      <circle cx="100" cy="100" r="95" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="2" />
      
      {/* Building/campus structure */}
      <g fill="currentColor">
        {/* Left building */}
        <rect x="40" y="70" width="35" height="70" fill="currentColor" />
        <rect x="48" y="80" width="6" height="8" fill="white" />
        <rect x="58" y="80" width="6" height="8" fill="white" />
        <rect x="48" y="92" width="6" height="8" fill="white" />
        <rect x="58" y="92" width="6" height="8" fill="white" />
        <rect x="48" y="104" width="6" height="8" fill="white" />
        <rect x="58" y="104" width="6" height="8" fill="white" />
        <rect x="48" y="116" width="6" height="8" fill="white" />
        <rect x="58" y="116" width="6" height="8" fill="white" />

        {/* Center (tall) building */}
        <rect x="82" y="50" width="36" height="90" fill="currentColor" />
        {/* Windows for center building */}
        <rect x="90" y="60" width="6" height="8" fill="white" />
        <rect x="100" y="60" width="6" height="8" fill="white" />
        <rect x="110" y="60" width="6" height="8" fill="white" />
        <rect x="90" y="72" width="6" height="8" fill="white" />
        <rect x="100" y="72" width="6" height="8" fill="white" />
        <rect x="110" y="72" width="6" height="8" fill="white" />
        <rect x="90" y="84" width="6" height="8" fill="white" />
        <rect x="100" y="84" width="6" height="8" fill="white" />
        <rect x="110" y="84" width="6" height="8" fill="white" />
        <rect x="90" y="96" width="6" height="8" fill="white" />
        <rect x="100" y="96" width="6" height="8" fill="white" />
        <rect x="110" y="96" width="6" height="8" fill="white" />
        <rect x="90" y="108" width="6" height="8" fill="white" />
        <rect x="100" y="108" width="6" height="8" fill="white" />
        <rect x="110" y="108" width="6" height="8" fill="white" />
        <rect x="90" y="120" width="6" height="8" fill="white" />
        <rect x="100" y="120" width="6" height="8" fill="white" />
        <rect x="110" y="120" width="6" height="8" fill="white" />

        {/* Right building */}
        <rect x="125" y="70" width="35" height="70" fill="currentColor" />
        <rect x="133" y="80" width="6" height="8" fill="white" />
        <rect x="143" y="80" width="6" height="8" fill="white" />
        <rect x="133" y="92" width="6" height="8" fill="white" />
        <rect x="143" y="92" width="6" height="8" fill="white" />
        <rect x="133" y="104" width="6" height="8" fill="white" />
        <rect x="143" y="104" width="6" height="8" fill="white" />
        <rect x="133" y="116" width="6" height="8" fill="white" />
        <rect x="143" y="116" width="6" height="8" fill="white" />

        {/* Roof triangle */}
        <polygon points="100,35 65,55 135,55" fill="currentColor" />
      </g>

      {/* Book/education icon at bottom */}
      <g stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M 75 160 Q 100 155 125 160" strokeLinecap="round" />
      </g>
    </svg>
  );
}
