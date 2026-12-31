import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

const geistSans = Geist({
	variable: "--font-sans",
	subsets: ["latin"],
})

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
})

const instrumentSerif = Instrument_Serif({
	variable: "--font-instrument-serif",
	weight: "400",
	style: ["normal", "italic"],
	subsets: ["latin"],
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://origami.paragon.et"

export const metadata: Metadata = {
	metadataBase: new URL(siteUrl),
	title: {
		default: "Origami — Studio-grade shadcn-native motion, shaders & UI",
		template: "%s · Origami",
	},
	description:
		"Studio-grade React/Next.js motion components, WebGL shaders, accessible UI primitives and production-ready landing pages — native to shadcn/ui. Free (MIT) + $149 lifetime Pro.",
	keywords: [
		"shadcn",
		"registry",
		"react components",
		"webgl shaders",
		"motion",
		"base ui",
		"radix ui",
		"landing pages",
	],
	openGraph: {
		type: "website",
		url: siteUrl,
		siteName: "Origami",
		title: "Origami — Studio-grade shadcn-native motion, shaders & UI",
		description:
			"Motion components, WebGL shaders and accessible UI primitives, native to shadcn/ui. Free (MIT) + $149 lifetime Pro.",
	},
	twitter: {
		card: "summary_large_image",
		title: "Origami — Studio-grade shadcn-native motion, shaders & UI",
	},
	robots: { index: true, follow: true },
}

export const viewport: Viewport = {
	themeColor: [
		{ media: "(prefers-color-scheme: dark)", color: "#06070A" },
		{ media: "(prefers-color-scheme: light)", color: "#F7F5F0" },
	],
}

/**
 * Theme bootstrap — "Obsidian Fold" is the site default (dark). A tiny inline
 * script applies the persisted choice before paint to avoid a flash.
 */
const themeBootstrap = `(function(){try{var t=localStorage.getItem("origami-theme");if(t==="light"){document.documentElement.classList.remove("dark")}else{document.documentElement.classList.add("dark")}}catch(e){document.documentElement.classList.add("dark")}})();`

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html
			lang="en"
			className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} dark h-full antialiased`}
		>
			<head>
				<script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
			</head>
			<body className="flex min-h-full flex-col">{children}</body>
		</html>
	)
}
