function Avatar({ name, color, size = "sm", ring = true }: { name: string; color: string; size?: "xs" | "sm" | "md" | "lg"; ring?: boolean }) {
    const initials = name.trim().split(/\s+/).slice(0, 2).map((n) => n[0]).join("").toUpperCase();
    const sz = { xs: "w-6 h-6 text-[9px]", sm: "w-8 h-8 text-[11px]", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base" };
    return (
        <div
            className={`${sz[size]} rounded-full flex items-center justify-center font-bold text-white shrink-0 ${ring ? "ring-2 ring-[#08081a]" : ""}`}
            style={{ background: color }}
        >
            {initials}
        </div>
    );
}

export default Avatar;