import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Akun() {
  const [daftar, setDaftar] = useState([])
  const [saya, setSaya] = useState('')
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data: u } = await supabase.auth.getUser()
    setSaya(u.user.id)
    const { data, error } = await supabase.from('akun').select('*').order('nama')
    if (error) return setPesan(error.message)
    setDaftar(data)
  }

  useEffect(() => { muat() }, [])

  async function simpan(e, id) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.from('akun').update(isi).eq('id', id)
    setPesan(error ? error.message : 'Akun tersimpan')
    muat()
  }

  return (
    <section>
      <h3>Akun</h3>
      {daftar.map(a => (
        <form key={a.id} onSubmit={e => simpan(e, a.id)}>
          <input name="nama" defaultValue={a.nama} required />
          <select name="peran" defaultValue={a.peran} disabled={a.id === saya}>
            <option value="admin">Admin</option>
            <option value="petugas">Petugas</option>
          </select>
          <button>Simpan</button>
        </form>
      ))}
      <p>{pesan}</p>
    </section>
  )
}