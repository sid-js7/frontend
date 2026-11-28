/** Console box: ink-free header row with a title, optional right slot, then the body. */
export default function Panel({ title, icon: Icon, right, className = '', bodyClassName = 'p-5 sm:p-6', children, ...rest }) {
  return (
    <section className={`hud flex min-w-0 flex-col border border-line bg-surface ${className}`} {...rest}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5">
        <h2 className="flex items-center gap-2 text-xl tracking-wide text-fg">
          {Icon && <Icon size={18} className="-mt-1 text-brand" />}
          {title}
        </h2>
        {right}
      </header>
      <div className={`min-h-0 flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
