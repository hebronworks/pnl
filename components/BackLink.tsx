"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { wasVisited } from "@/lib/visited";

/** 랜딩에서 왔으면 보던 위치로, 주소로 바로 들어왔으면 랜딩 첫 화면으로 간다. */
export default function BackLink(props: Omit<React.ComponentProps<typeof Link>, "href">) {
  const router = useRouter();
  return (
    <Link {...props} href="/" onClick={(e) => {
      if (!wasVisited() || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      router.back();
    }} />
  );
}
