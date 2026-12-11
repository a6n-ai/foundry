"use client"

import * as React from "react"
import {
  Avatar as BaseAvatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup as BaseAvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "../avatar"
import { cn } from "../cn"
import { initials } from "../initials"

type AvatarSize = number | "sm" | "default" | "lg"

function toBaseSize(size?: AvatarSize): "sm" | "default" | "lg" {
  if (size === "sm" || size === "default" || size === "lg") return size
  if (typeof size === "number") {
    if (size <= 24) return "sm"
    if (size >= 40) return "lg"
  }
  return "default"
}

function sizeStyle(size?: AvatarSize, style?: React.CSSProperties): React.CSSProperties | undefined {
  if (typeof size !== "number") return style
  return {
    width: size,
    height: size,
    fontSize: Math.max(10, Math.round(size * 0.4)),
    ...style,
  }
}

export type AvatarProps = Omit<React.ComponentProps<typeof BaseAvatar>, "size" | "style"> & {
  style?: React.CSSProperties
  size?: AvatarSize
  username?: string
  src?: string
  alt?: string
  title?: string
  letter?: string
  placeholder?: boolean
}

export function Avatar({
  size = "default",
  username,
  src,
  alt,
  title,
  letter,
  placeholder,
  className,
  style,
  children,
  ...props
}: AvatarProps) {
  const baseSize = toBaseSize(size)
  const labelText = letter ? letter.trim().slice(0, 2).toUpperCase() : username || title ? initials(title ?? username) : undefined
  const accessibleLabel =
    props["aria-label"] ??
    (letter && !title ? `Avatar with initials: ${labelText}` : title ?? username ?? alt)

  return (
    <BaseAvatar
      size={baseSize}
      title={title}
      aria-label={accessibleLabel}
      style={sizeStyle(size, style)}
      className={cn("min-w-0", className)}
      {...props}
    >
      {children ? (
        children
      ) : (
        <>
          {src ? <AvatarImage src={src} alt={alt ?? title ?? username ?? ""} /> : null}
          <AvatarFallback
            className={cn(
              "truncate font-medium",
              placeholder && !labelText && "bg-muted text-transparent"
            )}
          >
            {labelText ?? null}
          </AvatarFallback>
        </>
      )}
    </BaseAvatar>
  )
}

export type AvatarMember = {
  username?: string
  name?: string
  title?: string
  src?: string
  letter?: string
  alt?: string
}

export type AvatarGroupProps = React.ComponentProps<typeof BaseAvatarGroup> & {
  members?: AvatarMember[]
  limit?: number
  size?: AvatarSize
  overlap?: "auto" | number
  reverse?: boolean
}

export function AvatarGroup({
  members,
  limit,
  size = 32,
  overlap = "auto",
  reverse = false,
  className,
  children,
  ...props
}: AvatarGroupProps) {
  if (!members) {
    return (
      <BaseAvatarGroup className={className} {...props}>
        {children}
      </BaseAvatarGroup>
    )
  }

  const visible = limit !== undefined ? members.slice(0, limit) : members
  const overflow = limit !== undefined ? Math.max(0, members.length - limit) : 0
  const numericSize = typeof size === "number" ? size : size === "sm" ? 24 : size === "lg" ? 40 : 32
  const overlapPx = overlap === "auto" ? Math.max(4, Math.round(numericSize * 0.25)) : overlap

  return (
    <BaseAvatarGroup
      role="group"
      aria-label={props["aria-label"] ?? `${members.length} members`}
      className={cn("flex items-center space-x-0", className)}
      {...props}
    >
      {visible.map((member, index) => (
        <Avatar
          key={member.username ?? member.name ?? member.letter ?? index}
          size={size}
          username={member.username ?? member.name}
          src={member.src}
          alt={member.alt}
          title={member.title ?? member.name ?? member.username}
          letter={member.letter}
          style={{
            marginLeft: index === 0 ? 0 : -overlapPx,
            zIndex: reverse ? index + 1 : visible.length - index,
          }}
        />
      ))}
      {overflow > 0 ? (
        <AvatarGroupCount
          style={{
            ...sizeStyle(size),
            marginLeft: -overlapPx,
            zIndex: reverse ? visible.length + 1 : 0,
          }}
        >
          +{overflow}
        </AvatarGroupCount>
      ) : null}
    </BaseAvatarGroup>
  )
}

export type ProviderAvatarProps = Omit<AvatarProps, "src"> & {
  username: string
  src?: string
}

function makeProviderAvatar(provider: string) {
  return function ProviderAvatar({ username, title, ...props }: ProviderAvatarProps) {
    return (
      <Avatar
        data-provider={provider}
        username={username}
        title={title ?? `${provider}: ${username}`}
        {...props}
      />
    )
  }
}

export const GitHubAvatar = makeProviderAvatar("github")
export const GitLabAvatar = makeProviderAvatar("gitlab")
export const BitbucketAvatar = makeProviderAvatar("bitbucket")

export type AvatarWithIconProps = Omit<AvatarProps, "children"> & {
  icon: React.ReactNode
  iconBackground?: boolean
}

export function AvatarWithIcon({
  icon,
  iconBackground = false,
  size = "default",
  className,
  style,
  ...props
}: AvatarWithIconProps) {
  return (
    <BaseAvatar
      size={toBaseSize(size)}
      style={sizeStyle(size, style)}
      className={cn(
        "items-center justify-center",
        iconBackground ? "bg-muted text-foreground" : "bg-transparent text-foreground",
        className
      )}
      {...props}
    >
      <span className="inline-flex items-center justify-center [&>svg]:size-3.5" aria-hidden="true">
        {icon}
      </span>
    </BaseAvatar>
  )
}

export { AvatarImage, AvatarFallback, AvatarBadge, AvatarGroupCount }
