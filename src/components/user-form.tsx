"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export function UserForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      className="mt-12 flex max-w-md min-w-0 flex-col gap-3"
      autoComplete="off"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, role: "viewer" }),
        });
        const data = await res.json();
        setPending(false);
        setMsg(res.ok ? `Created viewer ${email}` : data.error ?? "Failed");
      }}
    >
      <h2 className="text-lg font-medium">Add viewer</h2>
      <div className="flex flex-col gap-2">
        <Label htmlFor="vemail">Email</Label>
        <Input id="vemail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="vpass">Password</Label>
        <Input id="vpass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {msg ? <p className="text-sm text-zinc-400">{msg}</p> : null}
      <Button type="submit" className="w-full sm:w-auto" pending={pending}>
        Create viewer
      </Button>
    </form>
  );
}
