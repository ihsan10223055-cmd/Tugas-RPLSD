import { useEffect, useState } from 'react'
import { supabase, berbayar } from './supabase'
import Area from './Area'
import Kendaraan from './Kendaraan'
import Transaksi from './Transaksi'
import Laporan from './Laporan'
import Akun from './Akun'

export default function App() {
  const [akun, setAkun] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  async function muatAkun(user) {
    if (!user) return setAkun(null)
    const { data, error } = await supabase
      .from('akun').select('nama, peran').eq('id', user.id).single()
    if (error) return setPesan(error.message)
    setAkun(data)
  }

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => muatAkun(data.session?.user))
  }, [])

  async function masuk(e) {
    e.preventDefault()
    setPesan('')
    const f = new FormData(e.target)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: f.get('email'),
      password: f.get('sandi'),
    })
    if (error) return setPesan(error.message)
    muatAkun(data.user)
  }

  async function keluar() {
    await supabase.auth.signOut()
    setAkun(null)
  }

  return (
    <main style={{ padding: 24 }}>
      <h2>Parkir Kampus {berbayar ? 'Berbayar' : 'Gratis'}</h2>
      {akun ? (
        <>
          <p>Halo, {akun.nama} ({akun.peran})</p>
          <button onClick={keluar}>Keluar</button>
          <Transaksi petugas={akun.peran === 'petugas'} onUbah={() => setVersi(v => v + 1)} />
          <Area key={versi} admin={akun.peran === 'admin'} />
          {akun.peran === 'admin' && <Kendaraan />}
          {berbayar && akun.peran === 'admin' && <Laporan />}
          {akun.peran === 'admin' && <Akun />}
        </>
      ) : (
        <form onSubmit={masuk}>
          <p><input name="email" type="email" placeholder="Email" required /></p>
          <p><input name="sandi" type="password" placeholder="Sandi" required /></p>
          <button>Masuk</button>
        </form>
      )}
      <p>{pesan}</p>
    </main>
  )
}