/** The holographic HR monogram. The favicons in public/ are cut from the same artwork. */
export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return <img src="/logo-mark.webp" alt="Harshil Raval logo" width={160} height={160} className={`object-contain ${className}`} />
}
