// Hồ sơ người dùng (bảng profiles). Tên và avatar hiện trong các nhóm; is_admin do quản trị viên đặt.
import { sb } from '@/lib/supabase'

export interface Profile {
  id: string
  display_name: string
  avatar: string
  is_admin: boolean
}

export async function getProfile(id: string): Promise<Profile | null> {
  const { data, error } = await sb()
    .from('profiles')
    .select('id, display_name, avatar, is_admin')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateProfile(id: string, display_name: string, avatar: string) {
  const { error } = await sb().from('profiles').update({ display_name: display_name.trim(), avatar }).eq('id', id)
  if (error) throw error
}

/** Đăng nhập Google rồi quay về đúng trang đang đứng. */
export async function signInWithGoogle(returnPath = location.pathname + location.search) {
  const { error } = await sb().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${location.origin}${returnPath}` },
  })
  if (error) throw error
}

export const signOut = () => sb().auth.signOut()
