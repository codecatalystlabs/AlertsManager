import { Avatar, AvatarFallback } from "moh-alerts-ui";

export const Initials = () => (
  <div className="flex flex-wrap items-center gap-3">
    <Avatar>
      <AvatarFallback className="text-sm font-semibold">SN</AvatarFallback>
    </Avatar>
    <Avatar>
      <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">JO</AvatarFallback>
    </Avatar>
    <Avatar>
      <AvatarFallback className="bg-uganda-yellow text-sm font-semibold text-slate-950">GA</AvatarFallback>
    </Avatar>
    <Avatar>
      <AvatarFallback className="bg-action/10 text-sm font-semibold text-action">PM</AvatarFallback>
    </Avatar>
  </div>
);

export const Sizes = () => (
  <div className="flex flex-wrap items-end gap-3">
    <Avatar className="h-6 w-6">
      <AvatarFallback className="text-[10px] font-semibold">RK</AvatarFallback>
    </Avatar>
    <Avatar className="h-8 w-8">
      <AvatarFallback className="text-xs font-semibold">RK</AvatarFallback>
    </Avatar>
    <Avatar>
      <AvatarFallback className="text-sm font-semibold">RK</AvatarFallback>
    </Avatar>
    <Avatar className="h-12 w-12">
      <AvatarFallback className="text-base font-semibold">RK</AvatarFallback>
    </Avatar>
  </div>
);

export const ProfileCredential = () => (
  <div className="flex items-center gap-4 rounded-2xl bg-slate-950 p-5 text-white">
    <div className="relative shrink-0">
      <Avatar className="h-16 w-16 rounded-2xl">
        <AvatarFallback className="rounded-2xl bg-uganda-yellow text-xl font-bold text-slate-950">AN</AvatarFallback>
      </Avatar>
      <span
        className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-slate-950 bg-emerald-500"
        title="Active"
      />
    </div>
    <div className="min-w-0">
      <p className="truncate text-lg font-semibold leading-tight tracking-tight">Agnes Namubiru</p>
      <p className="mt-0.5 truncate font-mono text-xs text-slate-300">@anamubiru · District Surveillance Focal Person, Mbale</p>
    </div>
  </div>
);

export const AssigneeRow = () => (
  <div className="w-full max-w-sm divide-y rounded-md border text-[13px]">
    {[
      { initials: "SN", name: "Sarah Nakato", role: "Desk verifier · Wakiso" },
      { initials: "JO", name: "James Okello", role: "Field verifier · Gulu" },
      { initials: "GA", name: "Grace Atim", role: "REOC lead · West Nile" },
    ].map((u) => (
      <div key={u.name} className="flex items-center gap-2.5 px-3 py-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="text-xs font-semibold">{u.initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-medium leading-tight">{u.name}</p>
          <p className="truncate text-xs text-muted-foreground">{u.role}</p>
        </div>
      </div>
    ))}
  </div>
);
