export default function Loading() {
  return (
    <div className="flex h-screen bg-background">
      <div className="w-64 bg-sidebar shadow-sm border-r border-sidebar-border">
        <div className="p-6">
          <div className="h-8 bg-muted rounded animate-pulse"></div>
        </div>
        <div className="mt-6 space-y-2 px-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-10 bg-muted rounded animate-pulse"></div>
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="bg-card shadow-sm border-b border-border px-6 py-4">
          <div className="h-8 bg-muted rounded animate-pulse w-48"></div>
        </div>
        <div className="flex-1 p-6">
          <div className="space-y-6">
            <div className="h-12 bg-muted rounded animate-pulse"></div>
            <div className="h-96 bg-muted rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  )
}
