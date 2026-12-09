"use client";

// Maximum number of characters allowed in an approval / resubmit comment.
export const MAX_COMMENT_LENGTH = 500;

// Approval / resubmit comments allow all characters — letters, numbers, spaces,
// and special characters. Only the maximum length is enforced.
export function sanitizeComment(value) {
  return (value || "").slice(0, MAX_COMMENT_LENGTH);
}

// Reusable textarea for approval / resubmit comments. It allows text, numbers,
// and special characters, enforces the 500-character limit, and shows a live
// character counter below the field.
export default function CommentField({
  value,
  onChange,
  rows = 3,
  placeholder = "Enter your comment...",
  className = "",
}) {
  const length = (value || "").length;
  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => onChange(sanitizeComment(e.target.value))}
        rows={rows}
        maxLength={MAX_COMMENT_LENGTH}
        className={`w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-[#3482AE] ${className}`}
        placeholder={placeholder}
      />
      <p className="text-xs text-gray-500 mt-1 text-right">
        {length}/{MAX_COMMENT_LENGTH} characters
        
      </p>
    </div>
  );
}
