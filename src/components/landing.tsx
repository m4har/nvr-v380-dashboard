"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { HardDrives, Record, MonitorPlay } from "@phosphor-icons/react";

const ease = [0.16, 1, 0.3, 1] as const;

export function Landing() {
  const reduce = useReducedMotion();

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-8 border-b border-zinc-800 bg-zinc-950/90 px-4 backdrop-blur md:px-8">
        <Link href="/" className="font-medium tracking-tight">
          NVR
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-zinc-400 md:flex">
          <a href="#record">Record</a>
          <a href="#quota">Quota</a>
          <a href="#deploy">Deploy</a>
        </nav>
        <Link
          href="/login"
          className="ml-auto inline-flex h-9 items-center rounded-[8px] bg-emerald-400 px-3 text-sm font-medium text-emerald-950 transition hover:bg-emerald-300 active:scale-[0.98]"
        >
          Sign in
        </Link>
      </header>

      <section className="mx-auto grid min-h-[100dvh] max-w-[1400px] grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 md:grid-cols-2 md:gap-16 md:px-8 md:pt-16 md:pb-20">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
        >
          <h1 className="max-w-[16ch] text-4xl font-medium tracking-tight text-zinc-50 md:text-5xl lg:text-6xl">
            Record cameras on your server
          </h1>
          <p className="mt-5 max-w-[42ch] text-base leading-relaxed text-zinc-400">
            Pull RTSP from the LAN, keep footage on disk you control, review it in the browser.
          </p>
          <div className="mt-8">
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-[8px] bg-emerald-400 px-5 text-sm font-medium text-emerald-950 transition hover:bg-emerald-300 active:scale-[0.98]"
            >
              Sign in
            </Link>
          </div>
        </motion.div>
        <motion.div
          className="relative aspect-video overflow-hidden rounded-[8px] border border-zinc-800"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: reduce ? 0 : 0.08, ease }}
        >
          <Image
            src="/marketing/hero-ops.jpg"
            alt="Dark operations desk with live camera monitors"
            fill
            priority
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </motion.div>
      </section>

      <section id="record" className="border-t border-zinc-800 bg-zinc-950">
        <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8 md:py-24">
          <h2 className="max-w-[18ch] text-2xl font-medium tracking-tight md:text-3xl">
            One device, every lens, one quota
          </h2>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-zinc-400">
            Dual and triple cameras sit together in the live grid. Storage is counted per device, not per URL.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-3 md:grid-rows-2">
            <motion.div
              className="relative min-h-[240px] overflow-hidden rounded-[8px] md:col-span-2 md:row-span-2 md:min-h-[420px]"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, ease }}
            >
              <Image
                src="/marketing/feature-camera.jpg"
                alt="Dual-lens outdoor camera on a wall at dusk"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 66vw"
              />
            </motion.div>
            <motion.div
              className="relative min-h-[200px] overflow-hidden rounded-[8px] bg-zinc-900"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, delay: reduce ? 0 : 0.06, ease }}
            >
              <Image
                src="/marketing/feature-storage.jpg"
                alt="Hard disk bays in a dark server chassis"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </motion.div>
            <div className="flex flex-col justify-end rounded-[8px] bg-emerald-950 px-5 py-6 text-emerald-100">
              <p className="num text-3xl font-medium tracking-tight">10 GB</p>
              <p className="mt-2 text-sm text-emerald-200/90">
                Example quota. Oldest files drop first when the camera fills its allotment.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-800">
        <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8">
          <h2 className="text-2xl font-medium tracking-tight md:text-3xl">How footage lands on disk</h2>
          <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <li>
              <Record size={22} weight="regular" className="text-emerald-400" />
              <h3 className="mt-4 text-base font-medium">Pull</h3>
              <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-zinc-400">
                MediaMTX holds the RTSP session. The dashboard never proxies the record path.
              </p>
            </li>
            <li>
              <HardDrives size={22} weight="regular" className="text-emerald-400" />
              <h3 className="mt-4 text-base font-medium">Store</h3>
              <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-zinc-400">
                Ten-minute fMP4 segments write to the active storage root. Older roots stay playable.
              </p>
            </li>
            <li>
              <MonitorPlay size={22} weight="regular" className="text-emerald-400" />
              <h3 className="mt-4 text-base font-medium">Review</h3>
              <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-zinc-400">
                Grid uses WebRTC. Timeline playback shows gaps when a camera was offline.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section id="quota" className="border-t border-zinc-800 bg-zinc-900">
        <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8">
          <h2 className="text-2xl font-medium tracking-tight md:text-3xl">Built for a public domain, private cameras</h2>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-zinc-400">
            Expose the dashboard on HTTPS. Keep RTSP on the LAN. Do not port-forward cameras.
          </p>
          <dl className="mt-10 grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
            <div>
              <dt className="text-sm font-medium">Quota, not calendar days</dt>
              <dd className="mt-2 max-w-[50ch] text-sm text-zinc-400">
                You set a byte cap per camera. A 10 GB cap at typical 1080p is hours of history, not weeks.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium">Swap a disk from the UI</dt>
              <dd className="mt-2 max-w-[50ch] text-sm text-zinc-400">
                Pick a new folder under allowed roots. Existing recordings stay indexed where they were written.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium">V380 without the app</dt>
              <dd className="mt-2 max-w-[50ch] text-sm text-zinc-400">
                Unlock RTSP once with a ceshi.ini card. Audio records when the camera puts AAC on that RTSP session.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium">Sign-in only</dt>
              <dd className="mt-2 max-w-[50ch] text-sm text-zinc-400">
                Local SQLite, admin and viewer roles, no public registration.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="deploy" className="border-t border-zinc-800">
        <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8">
          <h2 className="text-2xl font-medium tracking-tight md:text-3xl">Deploy on a VPS</h2>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-zinc-400">
            Recording needs this box on the same LAN as the cameras. Two containers: the dashboard (256 MB) and
            MediaMTX (384 MB). About 1 GB RAM for one Camera, one Channel with Preview, one viewer.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-2">
            <div className="min-w-0">
              <h3 className="text-base font-medium">Docker Compose</h3>
              <p className="mt-2 max-w-[50ch] text-sm text-zinc-400">
                Copy <span className="num text-zinc-300">.env.example</span> to{" "}
                <span className="num text-zinc-300">.env</span>. Set{" "}
                <span className="num text-zinc-300">HOOK_SECRET</span>,{" "}
                <span className="num text-zinc-300">BETTER_AUTH_SECRET</span>,{" "}
                <span className="num text-zinc-300">BETTER_AUTH_URL</span>,{" "}
                <span className="num text-zinc-300">CREDENTIAL_KEY</span>,{" "}
                <span className="num text-zinc-300">ADMIN_EMAIL</span>, and{" "}
                <span className="num text-zinc-300">ADMIN_PASSWORD</span>.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-[8px] bg-zinc-900 p-4 num text-sm text-zinc-200">{`cp .env.example .env
docker compose up --build -d`}</pre>
              <p className="mt-3 max-w-[50ch] text-sm text-zinc-400">
                Dashboard on port 3000. Check MediaMTX with{" "}
                <span className="num text-zinc-300">curl -sf http://127.0.0.1:9997/v3/config/global/get</span>.
              </p>
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-medium">Dokploy</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
                <li>Create a Compose service from this repo. Use the same <span className="num text-zinc-300">.env</span> keys as Compose.</li>
                <li>
                  Point Traefik at <span className="num text-zinc-300">app:3000</span> only. Do not put MediaMTX behind Traefik.
                </li>
                <li>
                  Publish MediaMTX <span className="num text-zinc-300">8889</span> and{" "}
                  <span className="num text-zinc-300">8189</span> tcp/udp on the host so the browser can WebRTC.
                </li>
                <li>
                  Set <span className="num text-zinc-300">WEBRTC_ADDITIONAL_HOSTS</span> to the public or LAN IP the
                  browser uses, or ICE fails.
                </li>
                <li>
                  Leave <span className="num text-zinc-300">HOOK_APP_URL=http://app:3000</span>. Do not add Caddy next to
                  Dokploy Traefik.
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-800">
        <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8">
          <h2 className="text-2xl font-medium tracking-tight">Open the console</h2>
          <p className="mt-3 max-w-[50ch] text-sm text-zinc-400">
            Use the admin email and password from your environment. Sign in from the top of this page.
          </p>
        </div>
      </section>

      <footer className="border-t border-zinc-800">
        <div className="mx-auto max-w-[1400px] px-4 py-8 text-sm text-zinc-500 md:px-8">
          <span>NVR</span>
        </div>
      </footer>
    </div>
  );
}
