export default function Input({
    label,
    type = "text",
    placeholder,
    value,
    onChange,
}) {
    return (
        <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">

                {label}

            </label>

            <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                className="
                    w-full
                    rounded-xl
                    border
                    border-slate-700
                    bg-slate-950
                    px-4
                    py-3.5
                    text-white
                    placeholder:text-slate-500
                    outline-none
                    transition-all
                    duration-300
                    focus:border-cyan-400
                    focus:ring-4
                    focus:ring-cyan-400/20
                "
            />

        </div>
    );
}