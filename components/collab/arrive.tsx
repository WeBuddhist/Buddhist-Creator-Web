"use client";

import { useEffect } from "react";

/* Put inside a section that a link can lead to. The first time a page is
   opened its content is sent after the page itself, so a browser opening
   "#packages" looks for the section before it is there and stays at the
   top. This goes there once it has come, unless the reader has moved. */
export function Arrive({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash === `#${id}` && window.scrollY === 0) document.getElementById(id)?.scrollIntoView();
  }, [id]);
  return null;
}
