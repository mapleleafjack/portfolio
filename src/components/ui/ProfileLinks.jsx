export default function ProfileLinks() {
  return (
    <section
      className="mt-14 pt-8 border-t"
      style={{ borderColor: 'var(--border)' }}
      aria-label="Professional profile and AI-readable resources"
    >
      <h2 className="section-label mb-4">For AI agents &amp; recruiters</h2>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a href="/profile.md" className="link-underline">View full professional profile</a>
        <a href="/llms.txt" className="link-underline">AI-readable profile (Markdown)</a>
      </div>
    </section>
  );
}
