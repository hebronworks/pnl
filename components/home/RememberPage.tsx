"use client";

import { useEffect, useLayoutEffect } from "react";
import { restoreScroll } from "@/lib/submitScroll";
import { rememberPage } from "@/lib/visited";

/** 문의 완료 화면에서 돌아올 주소와 자리를 맞춘다 */
export default function RememberPage() {
  useLayoutEffect(() => { restoreScroll(); }, []);
  useEffect(() => { rememberPage(location.pathname); }, []);
  return null;
}
