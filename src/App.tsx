import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, configured, money, errorMessage } from './lib'
import { LayoutDashboard, Users, HandCoins, LogOut, Plus, Search, Menu, X, Wallet, TrendingUp, AlertCircle, MessageCircle, ArrowDownLeft, ShieldCheck } from 'lucide-react'

type Client = { id: string; name: string; phone: string; created_at: string }
type Debt = { id: string; client_id: string; amount: number; paid_amount: number; due_date: string | null; note: string | null; status: string; created_at: string }
type Profile = { id: string; business_name: string | null; role: string }

export default function App() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState<'dashboard'|'clients'|'debts'>('dashboard')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [currency, setCurrency] = useState<Currency>('FCFA')
const [language, setLanguage] = useState<Language>('fr')
  const [clients, setClients] = useState<Client[]>([])
  const [debts, setDebts] = useState<Debt[]>([])
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [showClient, setShowClient] = useState(false)
  const [showDebt, setShowDebt] = useState(false)
  const [repayDebt, setRepayDebt] = useState<Debt | null>(null)

  useEffect(() => {
  if (!supabase) {
    setLoading(false)
    return
  }

  let mounted = true
  let authEventReceived = false

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, newSession) => {
      authEventReceived = true
      if (mounted) {
        setSession(newSession)
        setLoading(false)
      }
    }
  )

  supabase.auth.getSession().then(({ data, error }) => {
    if (mounted && !authEventReceived) {
      if (error) {
        setNotice(error.message)
      }
      setSession(data.session)
      setLoading(false)
    }
  })

  return () => {
    mounted = false
    listener.subscription.unsubscribe()
  }
}, [])

  useEffect(() => { if (session?.user) loadData() }, [session])

  async function loadData() {
    if (!supabase) return
    const uid = session.user.id
    const [p, c, d] = await Promise.all([
      supabase.from('profiles').select('id,business_name,role').eq('id', uid).maybeSingle(),
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
      supabase.from('debts').select('*').order('created_at', { ascending: false })
    ])
    if (p.error || c.error || d.error) setNotice(p.error?.message || c.error?.message || d.error?.message || '')
    setProfile(p.data)
    setClients(c.data || [])
    setDebts(d.data || [])
  }

  const clientMap = useMemo(() => new Map(clients.map(c => [c.id, c.name])), [clients])
  const totalDebt = debts.reduce((s,d) => s + Math.max(0, Number(d.amount)-Number(d.paid_amount)), 0)
  const totalPaid = debts.reduce((s,d) => s + Number(d.paid_amount), 0)
  const filteredClients = clients.filter(c => (c.name+' '+c.phone).toLowerCase().includes(search.toLowerCase()))
  const filteredDebts = debts.filter(d => (clientMap.get(d.client_id)||'').toLowerCase().includes(search.toLowerCase()))

  if (loading) return <div className="center-screen">Chargement de CLIENTPRO…</div>
  if (!configured) return <Setup />
  if (!session) return <Auth />

  async function signOut() { await supabase!.auth.signOut() }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'open':''}`}>
      <div className="brand"><div className="brand-mark">C</div><div><b>CLIENTPRO</b><small>Gestion commerciale</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace"><span className="avatar">{(profile?.business_name || 'E').slice(0,1).toUpperCase()}</span><div><b>{profile?.business_name || 'Mon entreprise'}</b><small>Espace commerçant</small></div></div>
      <nav>
        <button className={page==='dashboard'?'active':''} onClick={()=>{setPage('dashboard');setMobileNav(false)}}><LayoutDashboard/> Tableau de bord</button>
        <button className={page==='clients'?'active':''} onClick={()=>{setPage('clients');setMobileNav(false)}}><Users/> Clients <span className="nav-count">{clients.length}</span></button>
        <button className={page==='debts'?'active':''} onClick={()=>{setPage('debts');setMobileNav(false)}}><HandCoins/> Dettes <span className="nav-count">{debts.filter(d=>d.status!=='paid').length}</span></button>
      </nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/> Données protégées</div><button className="logout" onClick={signOut}><LogOut/> Déconnexion</button></div>
    </aside>
    {mobileNav && <div className="scrim" onClick={()=>setMobileNav(false)} />}
    <main className="main">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button><div><span className="eyebrow">VOTRE ESPACE</span><h1>{page==='dashboard'?'Tableau de bord':page==='clients'?'Mes clients':'Suivi des dettes'}</h1></div><div className="top-actions"><span className="online-dot"/> <span className="user-label">Connecté</span><span className="avatar small">{(profile?.business_name||'E').slice(0,1).toUpperCase()}</span></div></header>
      {notice && <div className="notice"><AlertCircle size={17}/>{notice}<button onClick={()=>setNotice('')}>Fermer</button></div>}
      {page==='dashboard' && <Dashboard clients={clients} debts={debts} totalDebt={totalDebt} totalPaid={totalPaid} clientMap={clientMap} onAddClient={()=>setShowClient(true)} onAddDebt={()=>setShowDebt(true)} />}
      {page==='clients' && <section className="panel"><div className="section-head"><div><h2>Répertoire clients</h2><p>Retrouvez les coordonnées de vos clients.</p></div><button className="primary" onClick={()=>setShowClient(true)}><Plus size={17}/> Ajouter un client</button></div><SearchBox value={search} onChange={setSearch}/><div className="table-wrap"><table><thead><tr><th>CLIENT</th><th>TÉLÉPHONE</th><th>AJOUTÉ LE</th></tr></thead><tbody>{filteredClients.map(c=><tr key={c.id}><td><b>{c.name}</b></td><td>{c.phone}</td><td>{new Date(c.created_at).toLocaleDateString('fr-FR')}</td></tr>)}</tbody></table>{filteredClients.length===0&&<Empty text="Aucun client pour le moment."/>}</div></section>}
      {page==='debts' && <section className="panel"><div className="section-head"><div><h2>Gestion des dettes</h2><p>Suivez les montants dus et les remboursements.</p></div><button className="primary" onClick={()=>setShowDebt(true)}><Plus size={17}/> Nouvelle dette</button></div><SearchBox value={search} onChange={setSearch}/><div className="table-wrap"><table><thead><tr><th>CLIENT</th><th>MONTANT INITIAL</th><th>RESTE À PAYER</th><th>ÉCHÉANCE</th><th>ÉTAT</th><th>ACTION</th></tr></thead><tbody>{filteredDebts.map(d=>{const remaining=Number(d.amount)-Number(d.paid_amount);return <tr key={d.id}><td><b>{clientMap.get(d.client_id)||'Client'}</b></td><td>{money(Number(d.amount))}</td><td className="amount">{money(remaining)}</td><td>{d.due_date?new Date(d.due_date+'T00:00:00').toLocaleDateString('fr-FR'):'—'}</td><td><span className={`status ${remaining<=0?'paid':'pending'}`}>{remaining<=0?'Payée':'En attente'}</span></td><td>{remaining>0&&<button className="text-btn" onClick={()=>setRepayDebt(d)}>Enregistrer paiement</button>}</td></tr>})}</tbody></table>{filteredDebts.length===0&&<Empty text="Aucune dette enregistrée."/>}</div></section>}
    </main>
    {showClient&&<ClientModal onClose={()=>setShowClient(false)} onSaved={async()=>{setShowClient(false);await loadData()}} />}
    {showDebt&&<DebtModal clients={clients} onClose={()=>setShowDebt(false)} onSaved={async()=>{setShowDebt(false);await loadData()}} />}
    {repayDebt&&<RepayModal debt={repayDebt} onClose={()=>setRepayDebt(null)} onSaved={async()=>{setRepayDebt(null);await loadData()}} />}
  </div>
}

function Setup(){return <div className="auth-bg"><div className="auth-card"><div className="brand centered"><div className="brand-mark">C</div><b>CLIENTPRO</b></div><h1>Configuration nécessaire</h1><p>Crée ton projet Supabase, exécute le script <code>supabase/schema.sql</code>, puis renseigne les variables dans le fichier <code>.env</code>.</p><ol><li>Copie <code>.env.example</code> vers <code>.env</code>.</li><li>Ajoute l'URL du projet et la clé anon/public Supabase.</li><li>Redémarre le serveur avec <code>npm run dev</code>.</li></ol></div></div>}

function Auth(){const [mode,setMode]=useState<'login'|'signup'>('login');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [business,setBusiness]=useState('');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');async function submit(e:FormEvent){e.preventDefault();setBusy(true);setErr('');try{if(mode==='signup'){const {data,error}=await supabase!.auth.signUp({email,password,options:{data:{business_name:business}}});if(error)throw error;if(!data.session)setErr('Compte créé. Vérifie ton e-mail pour confirmer ton inscription.')}else{const {error}=await supabase!.auth.signInWithPassword({email,password});if(error)throw error}}catch(e){setErr(errorMessage(e))}finally{setBusy(false)}}return <div className="auth-bg"><form className="auth-card" onSubmit={submit}><div className="brand centered"><div className="brand-mark">C</div><b>CLIENTPRO</b></div><span className="eyebrow">VOTRE GESTION, ENFIN SIMPLIFIÉE</span><h1>{mode==='login'?'Bon retour !':'Créer votre espace'}</h1><p>Gérez vos clients, vos ventes et vos dettes en toute simplicité.</p>{mode==='signup'&&<label>Nom de l'entreprise<input required value={business} onChange={e=>setBusiness(e.target.value)} placeholder="Ex. Boutique Awa"/></label>}<label>Adresse e-mail<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="vous@entreprise.com"/></label><label>Mot de passe<input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 caractères minimum"/></label>{err&&<div className="error">{err}</div>}<button className="primary full" disabled={busy}>{busy?'Patientez…':mode==='login'?'Se connecter':'Créer mon compte'}</button><p className="switch">{mode==='login'?'Pas encore de compte ?':'Vous avez déjà un compte ?'} <button type="button" onClick={()=>{setMode(mode==='login'?'signup':'login');setErr('')}}>{mode==='login'?'Créer un compte':'Se connecter'}</button></p><small className="legal">Connexion sécurisée par Supabase Auth.</small></form></div>}

function Dashboard({clients,debts,totalDebt,totalPaid,clientMap,onAddClient,onAddDebt}:any){const recent=debts.slice(0,5);return <><div className="welcome"><div><span className="eyebrow">VUE D'ENSEMBLE</span><h2>Bonjour 👋</h2><p>Voici la situation de votre activité.</p></div><div className="welcome-actions"><button className="secondary" onClick={onAddClient}><Plus size={16}/> Client</button><button className="primary" onClick={onAddDebt}><Plus size={16}/> Nouvelle dette</button></div></div><div className="stats"><Stat icon={<Users/>} label="Clients enregistrés" value={clients.length.toString()} tone="green"/><Stat icon={<HandCoins/>} label="Dettes restantes" value={money(totalDebt)} tone="orange"/><Stat icon={<Wallet/>} label="Remboursements reçus" value={money(totalPaid)} tone="blue"/><Stat icon={<TrendingUp/>} label="Dettes suivies" value={debts.length.toString()} tone="purple"/></div><section className="panel"><div className="section-head"><div><h2>Dernières dettes</h2><p>Les dernières opérations enregistrées.</p></div></div><div className="table-wrap"><table><thead><tr><th>CLIENT</th><th>MONTANT</th><th>RESTANT</th><th>STATUT</th></tr></thead><tbody>{recent.map((d:Debt)=><tr key={d.id}><td><b>{clientMap.get(d.client_id)||'Client'}</b></td><td>{money(Number(d.amount))}</td><td className="amount">{money(Math.max(0,Number(d.amount)-Number(d.paid_amount)))}</td><td><span className={`status ${d.status==='paid'?'paid':'pending'}`}>{d.status==='paid'?'Payée':'En attente'}</span></td></tr>)}</tbody></table>{recent.length===0&&<Empty text="Vos dettes apparaîtront ici dès leur création."/>}</div></section></>}
function Stat({icon,label,value,tone}:any){return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span>{label}</span><strong>{value}</strong></div>}
function SearchBox({value,onChange}:any){return <div className="searchbox"><Search size={17}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder="Rechercher un client…"/></div>}
function Empty({text}:any){return <div className="empty"><Users size={25}/>{text}</div>}

function ClientModal({onClose,onSaved}:any){const [name,setName]=useState('');const [phone,setPhone]=useState('');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');async function submit(e:FormEvent){e.preventDefault();setBusy(true);setErr('');const {error}=await supabase!.from('clients').insert({name:name.trim(),phone:phone.trim()});setBusy(false);if(error)setErr(error.message);else onSaved()}return <Modal title="Ajouter un client" onClose={onClose}><form onSubmit={submit}><label>Nom complet<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Nom du client"/></label><label>Numéro de téléphone<input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+229…"/></label>{err&&<div className="error">{err}</div>}<button className="primary full" disabled={busy}>{busy?'Enregistrement…':'Enregistrer le client'}</button></form></Modal>}
function DebtModal({clients,onClose,onSaved}:any){const [client,setClient]=useState(clients[0]?.id||'');const [amount,setAmount]=useState('');const [due,setDue]=useState('');const [note,setNote]=useState('');const [err,setErr]=useState('');const [busy,setBusy]=useState(false);async function submit(e:FormEvent){e.preventDefault();if(!client){setErr('Ajoute d’abord un client.');return}setBusy(true);const {error}=await supabase!.from('debts').insert({client_id:client,amount:Number(amount),paid_amount:0,due_date:due||null,note:note||null,status:'pending'});setBusy(false);if(error)setErr(error.message);else onSaved()}return <Modal title="Créer une dette" onClose={onClose}><form onSubmit={submit}><label>Client<select required value={client} onChange={e=>setClient(e.target.value)}><option value="">Choisir un client</option>{clients.map((c:Client)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Montant (FCFA)<input required min="1" type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ex. 25000"/></label><label>Date d'échéance<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label><label>Note (facultatif)<textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Détail de la dette"/></label>{err&&<div className="error">{err}</div>}<button className="primary full" disabled={busy}>{busy?'Enregistrement…':'Enregistrer la dette'}</button></form></Modal>}
function RepayModal({debt,onClose,onSaved}:any){const [amount,setAmount]=useState('');const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const remaining=Number(debt.amount)-Number(debt.paid_amount);async function submit(e:FormEvent){e.preventDefault();const n=Number(amount);if(n<=0||n>remaining){setErr('Montant invalide. Vérifie le solde restant.');return}setBusy(true);const {error}=await supabase!.rpc('record_repayment',{p_debt_id:debt.id,p_amount:n});setBusy(false);if(error)setErr(error.message);else onSaved()}return <Modal title="Enregistrer un remboursement" onClose={onClose}><form onSubmit={submit}><div className="balance">Solde restant <b>{money(remaining)}</b></div><label>Montant reçu (FCFA)<input type="number" min="1" max={remaining} required value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Montant reçu"/></label>{err&&<div className="error">{err}</div>}<button className="primary full" disabled={busy}>{busy?'Enregistrement…':'Confirmer le paiement'}</button></form></Modal>}
function Modal({title,onClose,children}:any){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><h2>{title}</h2><button onClick={onClose}><X/></button></div>{children}</div></div>}
