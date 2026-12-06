"use client";
export function AskLink() {
  return (
    <a
      href="#contact"
      onClick={(e) => {
        const trigger = document.getElementById("ask-kush-trigger");
        if (trigger) {
          e.preventDefault();
          trigger.click();
        }
      }}
    >
      Ask Kush ↗︎
    </a>
  );
}
