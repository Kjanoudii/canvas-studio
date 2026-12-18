import React from "react";

interface FormSuccessStateProps {
  title: string;
  body: string;
  accentColor?: string;
  children?: React.ReactNode;
}

export function FormSuccessState({
  title,
  body,
  accentColor = "var(--color-accent)",
  children,
}: FormSuccessStateProps) {
  return (
    <div className="bg-white min-h-screen flex flex-col items-center justify-center py-24 px-6 text-center">
      <div
        className="w-16 h-16 flex items-center justify-center mb-6"
        style={{ backgroundColor: `${accentColor}1A` }}
      >
        <svg
          className="w-8 h-8"
          style={{ color: accentColor }}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="font-display text-3xl font-normal text-gray-900 mb-3">{title}</h1>
      <p className={`font-sans text-base text-gray-500 max-w-md${children ? " mb-8" : ""}`}>
        {body}
      </p>
      {children}
    </div>
  );
}
