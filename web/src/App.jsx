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
  const [tab, setTab] = useState('Parkir')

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
    if (error) return setPesan('Email atau sandi salah')
    muatAkun(data.user)
  }

  async function keluar() {
    await supabase.auth.signOut()
    setAkun(null)
    setTab('Parkir')
  }

  const admin = akun?.peran === 'admin'
  const menu = ['Parkir', 'Area']
  if (admin) menu.push('Data', ...(berbayar ? ['Laporan'] : []), 'Akun')

  if (!akun) return (
    <main className="login">
      <form onSubmit={masuk}>
        <div className="logo">🅿️</div>
        <h1>Parkir Kampus</h1>
        <span className="label">{berbayar ? 'Berbayar' : 'Gratis'}</span>
        <input name="email" type="email" placeholder="Email" required />
        <input name="sandi" type="password" placeholder="Sandi" required />
        <button>Masuk</button>
        <p>{pesan}</p>
      </form>
    </main>
  )

  return (
    <main>
      <header>
        <div>
          <h1>🅿️ Parkir Kampus <span className="label">{berbayar ? 'Berbayar' : 'Gratis'}</span></h1>
          <small>Halo, {akun.nama} ({akun.peran})</small>
        </div>
        <button onClick={keluar}>Keluar</button>
      </header>
      <nav>
        {menu.map(m => (
          <button key={m} className={tab === m ? 'aktif' : ''} onClick={() => setTab(m)}>{m}</button>
        ))}
      </nav>
      {tab === 'Parkir' && <Transaksi petugas={akun.peran === 'petugas'} onUbah={() => {}} />}
      {tab === 'Area' && <Area admin={admin} />}
      {tab === 'Data' && <Kendaraan />}
      {tab === 'Laporan' && <Laporan />}
      {tab === 'Akun' && <Akun />}
    </main>
  )
}