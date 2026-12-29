"use client";

import {Avatar} from "@sy-inc/react";
import Image from "next/image";

const SRC = "https://assets.sy-inc.com/avatars/blue.jpg";

export function CustomImageComponent() {
  return (
    <Avatar>
      <Avatar.Image
        alt="John Doe"
        height={40}
        render={({alt, ...props}: any) => <Image alt={alt} {...props} />}
        src={SRC}
        width={40}
      />
      <Avatar.Fallback>JD</Avatar.Fallback>
    </Avatar>
  );
}
