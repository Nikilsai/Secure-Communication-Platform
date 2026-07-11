export default function Button({
    children,
    type = "button",
    className = "",
    disabled = false,
}) {
    return (
        <button
            type={type}
            disabled={disabled}
            className={`
            w-full
            rounded-xl
            bg-gradient-to-r
            from-indigo-600
            via-violet-600
            to-cyan-500
            py-3.5
            font-semibold
            text-white
            shadow-lg
            transition-all
            duration-300
            hover:scale-[1.02]
            hover:shadow-indigo-500/40
            active:scale-[0.98]
            disabled:opacity-60
            disabled:cursor-not-allowed
            ${className}
        `}
        >
            {children}
        </button>
    );
}