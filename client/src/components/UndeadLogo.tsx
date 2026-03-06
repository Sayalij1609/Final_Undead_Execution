
interface UndeadLogoProps {
    variant?: 'full' | 'icon' | 'minimal';
    className?: string;
    size?: number;
}

/* ─── Cyber Skull Emblem (icon-only) ─── */
function SkullEmblem({ size = 40 }: { size?: number }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="ue-skull-svg"
        >
            <defs>
                {/* Neon green glow filter */}
                <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <filter id="eyeGlow" x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <linearGradient id="skullGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#39FF14" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#00E5FF" stopOpacity="0.08" />
                </linearGradient>
                <linearGradient id="hexBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#39FF14" />
                    <stop offset="50%" stopColor="#00E5FF" />
                    <stop offset="100%" stopColor="#39FF14" />
                </linearGradient>
            </defs>

            {/* Hexagonal border frame */}
            <polygon
                points="60,5 110,30 110,90 60,115 10,90 10,30"
                fill="url(#skullGrad)"
                stroke="url(#hexBorder)"
                strokeWidth="2"
                opacity="0.9"
                filter="url(#neonGlow)"
            />

            {/* Inner hex accent */}
            <polygon
                points="60,15 100,35 100,85 60,105 20,85 20,35"
                fill="none"
                stroke="#39FF14"
                strokeWidth="0.5"
                opacity="0.25"
            />

            {/* Skull cranium */}
            <path
                d="M60,22 C78,22 92,36 92,54 C92,62 88,69 83,74 L83,82 C83,85 80,88 77,88 L43,88 C40,88 37,85 37,82 L37,74 C32,69 28,62 28,54 C28,36 42,22 60,22Z"
                fill="#0B0F1A"
                stroke="#39FF14"
                strokeWidth="1.5"
                opacity="0.95"
                filter="url(#neonGlow)"
            />

            {/* Circuit lines on the skull */}
            <path
                d="M42,40 L48,40 L52,36 M78,40 L72,40 L68,36"
                stroke="#39FF14"
                strokeWidth="0.8"
                fill="none"
                opacity="0.5"
            />
            <path
                d="M60,28 L60,34 M55,30 L55,33 M65,30 L65,33"
                stroke="#00E5FF"
                strokeWidth="0.6"
                fill="none"
                opacity="0.4"
            />
            {/* Side circuit traces */}
            <path
                d="M34,50 L38,50 L40,48 M86,50 L82,50 L80,48"
                stroke="#39FF14"
                strokeWidth="0.7"
                fill="none"
                opacity="0.35"
            />

            {/* Left eye socket */}
            <ellipse
                cx="47" cy="52" rx="9" ry="8"
                fill="#0B0F1A"
                stroke="#39FF14"
                strokeWidth="1.2"
            />
            {/* Left eye glow */}
            <ellipse
                cx="47" cy="52" rx="5" ry="4.5"
                fill="#39FF14"
                filter="url(#eyeGlow)"
                className="ue-eye-glow"
            />

            {/* Right eye socket */}
            <ellipse
                cx="73" cy="52" rx="9" ry="8"
                fill="#0B0F1A"
                stroke="#39FF14"
                strokeWidth="1.2"
            />
            {/* Right eye glow */}
            <ellipse
                cx="73" cy="52" rx="5" ry="4.5"
                fill="#39FF14"
                filter="url(#eyeGlow)"
                className="ue-eye-glow"
            />

            {/* Nose cavity */}
            <path
                d="M56,63 L60,68 L64,63"
                fill="none"
                stroke="#39FF14"
                strokeWidth="1"
                opacity="0.7"
            />

            {/* Jaw / teeth grid */}
            <rect x="44" y="75" width="32" height="10" rx="2"
                fill="none" stroke="#39FF14" strokeWidth="1" opacity="0.8" />
            {/* Teeth separators */}
            <line x1="48" y1="75" x2="48" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />
            <line x1="52" y1="75" x2="52" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />
            <line x1="56" y1="75" x2="56" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />
            <line x1="60" y1="75" x2="60" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />
            <line x1="64" y1="75" x2="64" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />
            <line x1="68" y1="75" x2="68" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />
            <line x1="72" y1="75" x2="72" y2="85" stroke="#39FF14" strokeWidth="0.7" opacity="0.6" />

            {/* Terminal cursor blink at bottom */}
            <rect x="50" y="98" width="20" height="2" rx="1"
                fill="#39FF14" opacity="0.6" className="ue-cursor-blink" />
        </svg>
    );
}

/* ─── Full Horizontal Logo (emblem + typography) ─── */
function FullLogo({ size = 40, className }: { size?: number; className?: string }) {
    return (
        <div className={`ue-logo ue-logo--full ${className || ''}`}>
            <SkullEmblem size={size} />
            <div className="ue-logo-text">
                <span className="ue-logo-text__primary">UNDEAD</span>
                <span className="ue-logo-text__secondary">EXECUTION</span>
            </div>
        </div>
    );
}

/* ─── Icon Logo (emblem only) ─── */
function IconLogo({ size = 40, className }: { size?: number; className?: string }) {
    return (
        <div className={`ue-logo ue-logo--icon ${className || ''}`}>
            <SkullEmblem size={size} />
        </div>
    );
}

/* ─── Minimal Logo (small emblem + stacked text) ─── */
function MinimalLogo({ size = 32, className }: { size?: number; className?: string }) {
    return (
        <div className={`ue-logo ue-logo--minimal ${className || ''}`}>
            <SkullEmblem size={size} />
            <div className="ue-logo-text ue-logo-text--compact">
                <span className="ue-logo-text__primary">UNDEAD</span>
                <span className="ue-logo-text__secondary">EXECUTION</span>
            </div>
        </div>
    );
}

/* ─── Main exported component ─── */
export default function UndeadLogo({ variant = 'full', className, size }: UndeadLogoProps) {
    switch (variant) {
        case 'icon':
            return <IconLogo size={size} className={className} />;
        case 'minimal':
            return <MinimalLogo size={size} className={className} />;
        case 'full':
        default:
            return <FullLogo size={size} className={className} />;
    }
}
