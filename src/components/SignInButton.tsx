"use client"

import { signIn } from "next-auth/react"
import { Button } from "@/components/ui/button"

export function SignInButton() {
  return (
    <Button 
      className="w-full" 
      size="lg" 
      onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
    >
      Sign in with Google
    </Button>
  )
}
