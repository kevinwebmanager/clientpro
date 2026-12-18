import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, configured, errorMessage } from './lib'
import {
  LayoutDashboard, Users, HandCoins, LogOut, Plus, Search,
  Menu, X, Wallet, TrendingUp, AlertCircle, ShieldCheck,
  ShoppingBag
} from 'lucide-react'

type Currency = 'XOF' | 'EUR' | 'USD'
type Language = 'fr' | 'en' | 'es'
type Page = 'dashboard' | 'clients' | 'debts' | 'orders'
type OrderStatus = 'pending' | 'in_progress' | 'delivered' | 'cancelled'

type Client = {
  id: string
  name: string
  phone: string
  created_at: string
}

type Debt = {
  id: string
  client_id: string
  amount: number
  paid_amount: number
  due_date: string | null
  note: string | null
  status: string
  created_at: string
}

type Order = {
  id: string
  owner_id: string
  client_id: string
  title: string
  description: string | null
  order_type: 'product' | 'service'
  amount: number
  order_date: string
  status: OrderStatus
  created_at: string
}

type Profile = {
  id: string
  business_name: string | null
  role: string
}

const translations: Record<Language, Record<string, string>> = {
  fr: {
    dashboard: 'Tableau de bord', clients: 'Mes clients',
    debts: 'Suivi des dettes', orders: 'Gestion des commandes',
    business: 'Mon entreprise', merchant: 'Espace commerçant',
    protected: 'Données protégées', logout: 'Déconnexion',
    connected: 'Connecté', workspace: 'VOTRE ESPACE',
    directory: 'Répertoire clients',
    directoryDesc: 'Retrouvez les coordonnées de vos clients.',
    addClient: 'Ajouter un client', newDebt: 'Nouvelle dette',
    client: 'CLIENT', phone: 'TÉLÉPHONE', added: 'AJOUTÉ LE',
    amount: 'MONTANT INITIAL', remaining: 'RESTE À PAYER',
    due: 'ÉCHÉANCE', state: 'ÉTAT', action: 'ACTION',
    debtManagement: 'Gestion des dettes',
    debtDesc: 'Suivez les montants dus et les remboursements.',
    search: 'Rechercher un client…',
    noClient: 'Aucun client pour le moment.',
    noDebt: 'Aucune dette enregistrée.',
    paid: 'Payée', pending: 'En attente',
    recordPayment: 'Enregistrer paiement',
    overview: "VUE D'ENSEMBLE", hello: 'Bonjour 👋',
    activity: 'Voici la situation de votre activité.',
    registered: 'Clients enregistrés', debtsLeft: 'Dettes restantes',
    repayments: 'Remboursements reçus', tracked: 'Dettes suivies',
    latest: 'Dernières dettes',
    latestDesc: 'Les dernières opérations enregistrées.',
    amountLabel: 'MONTANT', status: 'STATUT',
    emptyRecent: 'Vos dettes apparaîtront ici dès leur création.',
    setup: 'Configuration nécessaire',
    setupDesc: "Configure ton projet Supabase et les variables du fichier .env.",
    step1: 'Copie .env.example vers .env.',
    step2: "Ajoute l'URL du projet et la clé anon/public Supabase.",
    step3: 'Redémarre le serveur avec npm run dev.',
    welcome: 'VOTRE GESTION, ENFIN SIMPLIFIÉE',
    login: 'Bon retour !', signup: 'Créer votre espace',
    authDesc: 'Gérez vos clients, vos ventes et vos dettes en toute simplicité.',
    company: "Nom de l'entreprise", email: 'Adresse e-mail',
    password: 'Mot de passe', loginButton: 'Se connecter',
    signupButton: 'Créer mon compte', wait: 'Patientez…',
    noAccount: 'Pas encore de compte ?',
    haveAccount: 'Vous avez déjà un compte ?',
    createAccount: 'Créer un compte', loginLink: 'Se connecter',
    secureAuth: 'Connexion sécurisée par Supabase Auth.',
    confirmEmail: 'Compte créé. Vérifie ton e-mail pour confirmer ton inscription.',
    close: 'Fermer', fullName: 'Nom complet',
    phoneNumber: 'Numéro de téléphone', saveClient: 'Enregistrer le client',
    saving: 'Enregistrement…', createDebt: 'Créer une dette',
    chooseClient: 'Choisir un client', amountCurrency: 'Montant',
    dueDate: "Date d'échéance", note: 'Note (facultatif)',
    debtDetail: 'Détail de la dette',
    addFirstClient: "Ajoute d’abord un client.",
    saveDebt: 'Enregistrer la dette',
    repayment: 'Enregistrer un remboursement',
    balance: 'Solde restant', received: 'Montant reçu',
    invalidAmount: 'Montant invalide. Vérifie le solde restant.',
    confirmPayment: 'Confirmer le paiement',
    clientPlaceholder: 'Nom du client',
    businessPlaceholder: 'Ex. Boutique Awa',
    searchPlaceholder: 'Rechercher…',
    passwordPlaceholder: '8 caractères minimum',
    amountPlaceholder: 'Ex. 25000', receivedPlaceholder: 'Montant reçu',
    language: 'Langue', currency: 'Devise',
    loading: 'Chargement de CLIENTPRO…',
    noClientShort: 'Client', clientButton: 'Client',
    newOrder: 'Nouvelle commande', orderTitle: 'Nom du produit ou service',
    orderType: 'Type de commande', product: 'Produit', service: 'Service',
    orderDate: 'Date de commande', orderStatus: 'Statut',
    description: 'Description (facultatif)', saveOrder: 'Enregistrer la commande',
    noOrders: 'Aucune commande enregistrée.',
    in_progress: 'En cours', delivered: 'Livrée', cancelled: 'Annulée',
    orderAmount: 'Montant', updateStatus: 'Modifier le statut'
  },
  en: {
    dashboard: 'Dashboard', clients: 'My clients', debts: 'Debt tracking',
    orders: 'Order management', business: 'My business',
    merchant: 'Business space', protected: 'Protected data',
    logout: 'Log out', connected: 'Connected', workspace: 'YOUR WORKSPACE',
    directory: 'Client directory',
    directoryDesc: 'Find your clients’ contact details.',
    addClient: 'Add a client', newDebt: 'New debt', client: 'CLIENT',
    phone: 'PHONE', added: 'ADDED ON', amount: 'INITIAL AMOUNT',
    remaining: 'REMAINING', due: 'DUE DATE', state: 'STATUS',
    action: 'ACTION', debtManagement: 'Debt management',
    debtDesc: 'Track amounts owed and repayments.',
    search: 'Search for a client…', noClient: 'No clients yet.',
    noDebt: 'No debts recorded.', paid: 'Paid', pending: 'Pending',
    recordPayment: 'Record payment', overview: 'OVERVIEW',
    hello: 'Hello 👋', activity: 'Here is an overview of your business.',
    registered: 'Registered clients', debtsLeft: 'Outstanding debts',
    repayments: 'Payments received', tracked: 'Tracked debts',
    latest: 'Recent debts', latestDesc: 'Your latest recorded transactions.',
    amountLabel: 'AMOUNT', status: 'STATUS',
    emptyRecent: 'Your debts will appear here once created.',
    setup: 'Configuration required',
    setupDesc: 'Configure your Supabase project and .env variables.',
    step1: 'Copy .env.example to .env.',
    step2: 'Add your Supabase project URL and anon/public key.',
    step3: 'Restart the server using npm run dev.',
    welcome: 'YOUR BUSINESS, SIMPLIFIED', login: 'Welcome back!',
    signup: 'Create your workspace',
    authDesc: 'Manage your clients, sales and debts with ease.',
    company: 'Business name', email: 'Email address',
    password: 'Password', loginButton: 'Log in',
    signupButton: 'Create my account', wait: 'Please wait…',
    noAccount: "Don't have an account?", haveAccount: 'Already have an account?',
    createAccount: 'Create an account', loginLink: 'Log in',
    secureAuth: 'Secure authentication by Supabase Auth.',
    confirmEmail: 'Account created. Check your email to confirm registration.',
    close: 'Close', fullName: 'Full name', phoneNumber: 'Phone number',
    saveClient: 'Save client', saving: 'Saving…',
    createDebt: 'Create a debt', chooseClient: 'Choose a client',
    amountCurrency: 'Amount', dueDate: 'Due date',
    note: 'Note (optional)', debtDetail: 'Debt details',
    addFirstClient: 'Add a client first.', saveDebt: 'Save debt',
    repayment: 'Record a repayment', balance: 'Remaining balance',
    received: 'Amount received',
    invalidAmount: 'Invalid amount. Check the remaining balance.',
    confirmPayment: 'Confirm payment', clientPlaceholder: 'Client name',
    businessPlaceholder: 'E.g. Awa Shop', searchPlaceholder: 'Search…',
    passwordPlaceholder: 'Minimum 8 characters',
    amountPlaceholder: 'E.g. 25000', receivedPlaceholder: 'Amount received',
    language: 'Language', currency: 'Currency',
    loading: 'Loading CLIENTPRO…', noClientShort: 'Client',
    clientButton: 'Client', newOrder: 'New order',
    orderTitle: 'Product or service name', orderType: 'Order type',
    product: 'Product', service: 'Service', orderDate: 'Order date',
    orderStatus: 'Status', description: 'Description (optional)',
    saveOrder: 'Save order', noOrders: 'No orders recorded.',
    in_progress: 'In progress', delivered: 'Delivered',
    cancelled: 'Cancelled', orderAmount: 'Amount',
    updateStatus: 'Change status'
  },
  es: {
    dashboard: 'Panel de control', clients: 'Mis clientes',
    debts: 'Seguimiento de deudas', orders: 'Gestión de pedidos',
    business: 'Mi empresa', merchant: 'Espacio comercial',
    protected: 'Datos protegidos', logout: 'Cerrar sesión',
    connected: 'Conectado', workspace: 'TU ESPACIO',
    directory: 'Directorio de clientes',
    directoryDesc: 'Encuentra los datos de tus clientes.',
    addClient: 'Añadir cliente', newDebt: 'Nueva deuda',
    client: 'CLIENTE', phone: 'TELÉFONO', added: 'AÑADIDO EL',
    amount: 'IMPORTE INICIAL', remaining: 'PENDIENTE',
    due: 'VENCIMIENTO', state: 'ESTADO', action: 'ACCIÓN',
    debtManagement: 'Gestión de deudas',
    debtDesc: 'Controla las cantidades pendientes y los pagos.',
    search: 'Buscar un cliente…',
    noClient: 'Todavía no hay clientes.',
    noDebt: 'No hay deudas registradas.', paid: 'Pagada',
    pending: 'Pendiente', recordPayment: 'Registrar pago',
    overview: 'RESUMEN GENERAL', hello: 'Hola 👋',
    activity: 'Aquí está el estado de tu actividad.',
    registered: 'Clientes registrados', debtsLeft: 'Deudas pendientes',
    repayments: 'Pagos recibidos', tracked: 'Deudas registradas',
    latest: 'Últimas deudas',
    latestDesc: 'Las últimas operaciones registradas.',
    amountLabel: 'IMPORTE', status: 'ESTADO',
    emptyRecent: 'Tus deudas aparecerán aquí cuando las crees.',
    setup: 'Configuración necesaria',
    setupDesc: 'Configura tu proyecto Supabase y las variables .env.',
    step1: 'Copia .env.example a .env.',
    step2: 'Añade la URL del proyecto y la clave anon/public de Supabase.',
    step3: 'Reinicia el servidor con npm run dev.',
    welcome: 'TU GESTIÓN, MÁS SENCILLA',
    login: '¡Bienvenido de nuevo!', signup: 'Crear tu espacio',
    authDesc: 'Gestiona tus clientes, ventas y deudas fácilmente.',
    company: 'Nombre de la empresa', email: 'Correo electrónico',
    password: 'Contraseña', loginButton: 'Iniciar sesión',
    signupButton: 'Crear mi cuenta', wait: 'Espera…',
    noAccount: '¿Todavía no tienes una cuenta?',
    haveAccount: '¿Ya tienes una cuenta?',
    createAccount: 'Crear una cuenta', loginLink: 'Iniciar sesión',
    secureAuth: 'Autenticación segura mediante Supabase Auth.',
    confirmEmail: 'Cuenta creada. Revisa tu correo para confirmar el registro.',
    close: 'Cerrar', fullName: 'Nombre completo',
    phoneNumber: 'Número de teléfono', saveClient: 'Guardar cliente',
    saving: 'Guardando…', createDebt: 'Crear una deuda',
    chooseClient: 'Seleccionar cliente', amountCurrency: 'Importe',
    dueDate: 'Fecha de vencimiento', note: 'Nota (opcional)',
    debtDetail: 'Detalles de la deuda',
    addFirstClient: 'Añade primero un cliente.',
    saveDebt: 'Guardar deuda', repayment: 'Registrar un pago',
    balance: 'Saldo pendiente', received: 'Importe recibido',
    invalidAmount: 'Importe no válido. Comprueba el saldo pendiente.',
    confirmPayment: 'Confirmar pago', clientPlaceholder: 'Nombre del cliente',
    businessPlaceholder: 'Ej. Tienda Awa', searchPlaceholder: 'Buscar…',
    passwordPlaceholder: 'Mínimo 8 caracteres',
    amountPlaceholder: 'Ej. 25000', receivedPlaceholder: 'Importe recibido',
    language: 'Idioma', currency: 'Moneda',
    loading: 'Cargando CLIENTPRO…', noClientShort: 'Cliente',
    clientButton: 'Cliente', newOrder: 'Nuevo pedido',
    orderTitle: 'Nombre del producto o servicio', orderType: 'Tipo de pedido',
    product: 'Producto', service: 'Servicio', orderDate: 'Fecha del pedido',
    orderStatus: 'Estado', description: 'Descripción (opcional)',
    saveOrder: 'Guardar pedido', noOrders: 'No hay pedidos registrados.',
    in_progress: 'En curso', delivered: 'Entregado',
    cancelled: 'Cancelado', orderAmount: 'Importe',
    updateStatus: 'Cambiar estado'
  }
}

const locale: Record<Language, string> = {
  fr: 'fr-FR', en: 'en-US', es: 'es-ES'
}

function formatMoney(value: number, currency: Currency, language: Language) {
  return new Intl.NumberFormat(locale[language], {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'XOF' ? 0 : 2
  }).format(Number(value) || 0)
}

function formatDate(value: string, language: Language) {
  return new Date(value).toLocaleDateString(locale[language])
}

export default function App() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState<Page>('dashboard')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [currency, setCurrency] = useState<Currency>('XOF')
  const [language, setLanguage] = useState<Language>('fr')
  const [clients, setClients] = useState<Client[]>([])
  const [debts, setDebts] = useState<Debt[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [showClient, setShowClient] = useState(false)
  const [showDebt, setShowDebt] = useState(false)
  const [showOrder, setShowOrder] = useState(false)
  const [repayDebt, setRepayDebt] = useState<Debt | null>(null)

  const t = (key: string) => translations[language][key] || translations.fr[key] || key
  const money = (value: number) => formatMoney(value, currency, language)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    let mounted = true
    let authEventReceived = false
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      authEventReceived = true
      if (mounted) {
        setSession(newSession)
        setLoading(false)
      }
    })
    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted && !authEventReceived) {
        if (error) setNotice(error.message)
        setSession(data.session)
        setLoading(false)
      }
    })
    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (session?.user) loadData()
  }, [session])

  async function loadData() {
    if (!supabase || !session?.user) return
    const uid = session.user.id
    const [p, c, d, o] = await Promise.all([
      supabase.from('profiles').select('id,business_name,role').eq('id', uid).maybeSingle(),
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
      supabase.from('debts').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false })
    ])
    if (p.error || c.error || d.error || o.error) {
      setNotice(p.error?.message || c.error?.message || d.error?.message || o.error?.message || '')
    }
    setProfile(p.data)
    setClients(c.data || [])
    setDebts(d.data || [])
    setOrders(o.data || [])
  }

  const clientMap = useMemo(
    () => new Map(clients.map(c => [c.id, c.name])),
    [clients]
  )

  const totalDebt = debts.reduce(
    (s, d) => s + Math.max(0, Number(d.amount) - Number(d.paid_amount)), 0
  )
  const totalPaid = debts.reduce((s, d) => s + Number(d.paid_amount), 0)
  const filteredClients = clients.filter(c =>
    (c.name + ' ' + c.phone).toLowerCase().includes(search.toLowerCase())
  )
  const filteredDebts = debts.filter(d =>
    (clientMap.get(d.client_id) || '').toLowerCase().includes(search.toLowerCase())
  )
  const filteredOrders = orders.filter(o =>
    ((clientMap.get(o.client_id) || '') + ' ' + o.title).toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="center-screen">{t('loading')}</div>
  if (!configured) return <Setup language={language} />
  if (!session) return <Auth language={language} />

  async function signOut() {
    await supabase!.auth.signOut()
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    const { error } = await supabase!.from('orders')
      .update({ status }).eq('id', orderId)
    if (error) setNotice(error.message)
    else await loadData()
  }

  const pageTitle = page === 'dashboard' ? t('dashboard')
    : page === 'clients' ? t('clients')
    : page === 'debts' ? t('debts') : t('orders')

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">C</div>
          <div><b>CLIENTPRO</b><small>Gestion commerciale</small></div>
          <button className="mobile-close" onClick={() => setMobileNav(false)}><X /></button>
        </div>

        <div className="workspace">
          <span className="avatar">{(profile?.business_name || 'E').slice(0, 1).toUpperCase()}</span>
          <div><b>{profile?.business_name || t('business')}</b><small>{t('merchant')}</small></div>
        </div>

        <nav>
          <button className={page === 'dashboard' ? 'active' : ''} onClick={() => { setPage('dashboard'); setMobileNav(false) }}>
            <LayoutDashboard /> {t('dashboard')}
          </button>
          <button className={page === 'clients' ? 'active' : ''} onClick={() => { setPage('clients'); setMobileNav(false) }}>
            <Users /> {t('clients')} <span className="nav-count">{clients.length}</span>
          </button>
          <button className={page === 'debts' ? 'active' : ''} onClick={() => { setPage('debts'); setMobileNav(false) }}>
            <HandCoins /> {t('debts')} <span className="nav-count">{debts.filter(d => d.status !== 'paid').length}</span>
          </button>
          <button className={page === 'orders' ? 'active' : ''} onClick={() => { setPage('orders'); setMobileNav(false) }}>
            <ShoppingBag /> {t('orders')} <span className="nav-count">{orders.length}</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="secure"><ShieldCheck size={17} /> {t('protected')}</div>
          <button className="logout" onClick={signOut}><LogOut /> {t('logout')}</button>
        </div>
      </aside>

      {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)} />}

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu /></button>
          <div><span className="eyebrow">{t('workspace')}</span><h1>{pageTitle}</h1></div>
          <div className="top-actions">
            <select aria-label={t('currency')} value={currency} onChange={e => setCurrency(e.target.value as Currency)}>
              <option value="XOF">FCFA (XOF)</option>
              <option value="EUR">Euro (EUR €)</option>
              <option value="USD">Dollar (USD $)</option>
            </select>
            <select aria-label={t('language')} value={language} onChange={e => setLanguage(e.target.value as Language)}>
              <option value="fr">🇫🇷 Français</option>
              <option value="en">🇬🇧 English</option>
              <option value="es">🇪🇸 Español</option>
            </select>
            <span className="online-dot" />
            <span className="user-label">{t('connected')}</span>
            <span className="avatar small">{(profile?.business_name || 'E').slice(0, 1).toUpperCase()}</span>
          </div>
        </header>

        {notice && <div className="notice"><AlertCircle size={17} />{notice}<button onClick={() => setNotice('')}>{t('close')}</button></div>}

        {page === 'dashboard' && (
          <Dashboard
            clients={clients} debts={debts} totalDebt={totalDebt}
            totalPaid={totalPaid} clientMap={clientMap} money={money} t={t}
            onAddClient={() => setShowClient(true)}
            onAddDebt={() => setShowDebt(true)}
          />
        )}

        {page === 'clients' && (
          <section className="panel">
            <div className="section-head">
              <div><h2>{t('directory')}</h2><p>{t('directoryDesc')}</p></div>
              <button className="primary" onClick={() => setShowClient(true)}><Plus size={17} /> {t('addClient')}</button>
            </div>
            <SearchBox value={search} onChange={setSearch} t={t} />
            <div className="table-wrap">
              <table>
                <thead><tr><th>{t('client')}</th><th>{t('phone')}</th><th>{t('added')}</th></tr></thead>
                <tbody>
                  {filteredClients.map(c => <tr key={c.id}><td><b>{c.name}</b></td><td>{c.phone}</td><td>{formatDate(c.created_at, language)}</td></tr>)}
                </tbody>
              </table>
              {filteredClients.length === 0 && <Empty text={t('noClient')} />}
            </div>
          </section>
        )}

        {page === 'debts' && (
          <section className="panel">
            <div className="section-head">
              <div><h2>{t('debtManagement')}</h2><p>{t('debtDesc')}</p></div>
              <button className="primary" onClick={() => setShowDebt(true)}><Plus size={17} /> {t('newDebt')}</button>
            </div>
            <SearchBox value={search} onChange={setSearch} t={t} />
            <div className="table-wrap">
              <table>
                <thead><tr><th>{t('client')}</th><th>{t('amount')}</th><th>{t('remaining')}</th><th>{t('due')}</th><th>{t('state')}</th><th>{t('action')}</th></tr></thead>
                <tbody>
                  {filteredDebts.map(d => {
                    const remaining = Number(d.amount) - Number(d.paid_amount)
                    return <tr key={d.id}>
                      <td><b>{clientMap.get(d.client_id) || t('noClientShort')}</b></td>
                      <td>{money(Number(d.amount))}</td>
                      <td className="amount">{money(remaining)}</td>
                      <td>{d.due_date ? formatDate(d.due_date, language) : '—'}</td>
                      <td><span className={`status ${remaining <= 0 ? 'paid' : 'pending'}`}>{remaining <= 0 ? t('paid') : t('pending')}</span></td>
                      <td>{remaining > 0 && <button className="text-btn" onClick={() => setRepayDebt(d)}>{t('recordPayment')}</button>}</td>
                    </tr>
                  })}
                </tbody>
              </table>
              {filteredDebts.length === 0 && <Empty text={t('noDebt')} />}
            </div>
          </section>
        )}

        {page === 'orders' && (
          <section className="panel">
            <div className="section-head">
              <div><h2>{t('orders')}</h2><p>{t('orders')}</p></div>
              <button className="primary" onClick={() => setShowOrder(true)}><Plus size={17} /> {t('newOrder')}</button>
            </div>
            <SearchBox value={search} onChange={setSearch} t={t} />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('client')}</th><th>{t('orderTitle')}</th>
                    <th>{t('orderType')}</th><th>{t('orderAmount')}</th>
                    <th>{t('orderDate')}</th><th>{t('orderStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map(o => (
                    <tr key={o.id}>
                      <td><b>{clientMap.get(o.client_id) || t('noClientShort')}</b></td>
                      <td><b>{o.title}</b>{o.description && <small style={{ display: 'block' }}>{o.description}</small>}</td>
                      <td>{o.order_type === 'product' ? t('product') : t('service')}</td>
                      <td className="amount">{money(Number(o.amount))}</td>
                      <td>{formatDate(o.order_date, language)}</td>
                      <td>
                        <select value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value as OrderStatus)}>
                          <option value="pending">{t('pending')}</option>
                          <option value="in_progress">{t('in_progress')}</option>
                          <option value="delivered">{t('delivered')}</option>
                          <option value="cancelled">{t('cancelled')}</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredOrders.length === 0 && <Empty text={t('noOrders')} />}
            </div>
          </section>
        )}
      </main>

      {showClient && <ClientModal onClose={() => setShowClient(false)} onSaved={async () => { setShowClient(false); await loadData() }} t={t} />}
      {showDebt && <DebtModal clients={clients} onClose={() => setShowDebt(false)} onSaved={async () => { setShowDebt(false); await loadData() }} currency={currency} t={t} />}
      {showOrder && <OrderModal clients={clients} userId={session.user.id} currency={currency} onClose={() => setShowOrder(false)} onSaved={async () => { setShowOrder(false); await loadData() }} t={t} />}
      {repayDebt && <RepayModal debt={repayDebt} onClose={() => setRepayDebt(null)} onSaved={async () => { setRepayDebt(null); await loadData() }} money={money} t={t} currency={currency} />}
    </div>
  )
}

function Setup({ language = 'fr' }: { language?: Language }) {
  const t = (key: string) => translations[language][key] || translations.fr[key] || key
  return <div className="auth-bg"><div className="auth-card">
    <div className="brand centered"><div className="brand-mark">C</div><b>CLIENTPRO</b></div>
    <h1>{t('setup')}</h1><p>{t('setupDesc')}</p>
    <ol><li>{t('step1')}</li><li>{t('step2')}</li><li>{t('step3')}</li></ol>
  </div></div>
}

function Auth({ language = 'fr' }: { language?: Language }) {
  const t = (key: string) => translations[language][key] || translations.fr[key] || key
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [business, setBusiness] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase!.auth.signUp({
          email, password, options: { data: { business_name: business } }
        })
        if (error) throw error
        if (!data.session) setErr(t('confirmEmail'))
      } else {
        const { error } = await supabase!.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (e) {
      setErr(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return <div className="auth-bg"><form className="auth-card" onSubmit={submit}>
    <div className="brand centered"><div className="brand-mark">C</div><b>CLIENTPRO</b></div>
    <span className="eyebrow">{t('welcome')}</span>
    <h1>{mode === 'login' ? t('login') : t('signup')}</h1><p>{t('authDesc')}</p>
    {mode === 'signup' && <label>{t('company')}<input required value={business} onChange={e => setBusiness(e.target.value)} placeholder={t('businessPlaceholder')} /></label>}
    <label>{t('email')}<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="vous@entreprise.com" /></label>
    <label>{t('password')}<input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={t('passwordPlaceholder')} /></label>
    {err && <div className="error">{err}</div>}
    <button className="primary full" disabled={busy}>{busy ? t('wait') : mode === 'login' ? t('loginButton') : t('signupButton')}</button>
    <p className="switch">{mode === 'login' ? t('noAccount') : t('haveAccount')} {' '}
      <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr('') }}>{mode === 'login' ? t('createAccount') : t('loginLink')}</button>
    </p>
    <small className="legal">{t('secureAuth')}</small>
  </form></div>
}

function Dashboard({ clients, debts, totalDebt, totalPaid, clientMap, onAddClient, onAddDebt, money, t }: any) {
  const recent = debts.slice(0, 5)
  return <>
    <div className="welcome">
      <div><span className="eyebrow">{t('overview')}</span><h2>{t('hello')}</h2><p>{t('activity')}</p></div>
      <div className="welcome-actions">
        <button className="secondary" onClick={onAddClient}><Plus size={16} /> {t('clientButton')}</button>
        <button className="primary" onClick={onAddDebt}><Plus size={16} /> {t('newDebt')}</button>
      </div>
    </div>
    <div className="stats">
      <Stat icon={<Users />} label={t('registered')} value={clients.length.toString()} tone="green" />
      <Stat icon={<HandCoins />} label={t('debtsLeft')} value={money(totalDebt)} tone="orange" />
      <Stat icon={<Wallet />} label={t('repayments')} value={money(totalPaid)} tone="blue" />
      <Stat icon={<TrendingUp />} label={t('tracked')} value={debts.length.toString()} tone="purple" />
    </div>
    <section className="panel">
      <div className="section-head"><div><h2>{t('latest')}</h2><p>{t('latestDesc')}</p></div></div>
      <div className="table-wrap">
        <table><thead><tr><th>{t('client')}</th><th>{t('amountLabel')}</th><th>{t('remaining')}</th><th>{t('status')}</th></tr></thead>
          <tbody>{recent.map((d: Debt) => <tr key={d.id}>
            <td><b>{clientMap.get(d.client_id) || t('noClientShort')}</b></td>
            <td>{money(Number(d.amount))}</td>
            <td className="amount">{money(Math.max(0, Number(d.amount) - Number(d.paid_amount)))}</td>
            <td><span className={`status ${d.status === 'paid' ? 'paid' : 'pending'}`}>{d.status === 'paid' ? t('paid') : t('pending')}</span></td>
          </tr>)}</tbody>
        </table>
        {recent.length === 0 && <Empty text={t('emptyRecent')} />}
      </div>
    </section>
  </>
}

function Stat({ icon, label, value, tone }: any) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span>{label}</span><strong>{value}</strong></div>
}

function SearchBox({ value, onChange, t }: any) {
  return <div className="searchbox"><Search size={17} /><input value={value} onChange={e => onChange(e.target.value)} placeholder={t('searchPlaceholder')} /></div>
}

function Empty({ text }: any) {
  return <div className="empty"><Users size={25} />{text}</div>
}

function ClientModal({ onClose, onSaved, t }: any) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const { error } = await supabase!.from('clients').insert({ name: name.trim(), phone: phone.trim() })
    setBusy(false)
    if (error) setErr(error.message)
    else onSaved()
  }

  return <Modal title={t('addClient')} onClose={onClose}><form onSubmit={submit}>
    <label>{t('fullName')}<input required value={name} onChange={e => setName(e.target.value)} placeholder={t('clientPlaceholder')} /></label>
    <label>{t('phoneNumber')}<input required value={phone} onChange={e => setPhone(e.target.value)} placeholder="+229…" /></label>
    {err && <div className="error">{err}</div>}
    <button className="primary full" disabled={busy}>{busy ? t('saving') : t('saveClient')}</button>
  </form></Modal>
}

function DebtModal({ clients, onClose, onSaved, currency, t }: any) {
  const [client, setClient] = useState(clients[0]?.id || '')
  const [amount, setAmount] = useState('')
  const [due, setDue] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!client) { setErr(t('addFirstClient')); return }
    if (Number(amount) <= 0) { setErr(t('invalidAmount')); return }
    setBusy(true)
    const { error } = await supabase!.from('debts').insert({
      client_id: client, amount: Number(amount), paid_amount: 0,
      due_date: due || null, note: note || null, status: 'pending'
    })
    setBusy(false)
    if (error) setErr(error.message)
    else onSaved()
  }

  return <Modal title={t('createDebt')} onClose={onClose}><form onSubmit={submit}>
    <label>{t('client')}<select required value={client} onChange={e => setClient(e.target.value)}>
      <option value="">{t('chooseClient')}</option>
      {clients.map((c: Client) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select></label>
    <label>{t('amountCurrency')} ({currency})<input required min="1" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder={t('amountPlaceholder')} /></label>
    <label>{t('dueDate')}<input type="date" value={due} onChange={e => setDue(e.target.value)} /></label>
    <label>{t('note')}<textarea value={note} onChange={e => setNote(e.target.value)} placeholder={t('debtDetail')} /></label>
    {err && <div className="error">{err}</div>}
    <button className="primary full" disabled={busy}>{busy ? t('saving') : t('saveDebt')}</button>
  </form></Modal>
}

function OrderModal({ clients, userId, currency, onClose, onSaved, t }: any) {
  const [client, setClient] = useState(clients[0]?.id || '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<'product' | 'service'>('product')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [status, setStatus] = useState<OrderStatus>('pending')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!client) { setErr(t('addFirstClient')); return }
    if (!title.trim() || Number(amount) <= 0) { setErr(t('invalidAmount')); return }
    setBusy(true)
    const { error } = await supabase!.from('orders').insert({
      owner_id: userId,
      client_id: client,
      title: title.trim(),
      description: description.trim() || null,
      order_type: type,
      amount: Number(amount),
      order_date: date,
      status
    })
    setBusy(false)
    if (error) setErr(error.message)
    else onSaved()
  }

  return <Modal title={t('newOrder')} onClose={onClose}><form onSubmit={submit}>
    <label>{t('client')}<select required value={client} onChange={e => setClient(e.target.value)}>
      <option value="">{t('chooseClient')}</option>
      {clients.map((c: Client) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select></label>
    <label>{t('orderType')}<select value={type} onChange={e => setType(e.target.value as 'product' | 'service')}>
      <option value="product">{t('product')}</option>
      <option value="service">{t('service')}</option>
    </select></label>
    <label>{t('orderTitle')}<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
    <label>{t('description')}<textarea value={description} onChange={e => setDescription(e.target.value)} /></label>
    <label>{t('amountCurrency')} ({currency})<input required min="1" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder={t('amountPlaceholder')} /></label>
    <label>{t('orderDate')}<input required type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
    <label>{t('orderStatus')}<select value={status} onChange={e => setStatus(e.target.value as OrderStatus)}>
      <option value="pending">{t('pending')}</option>
      <option value="in_progress">{t('in_progress')}</option>
      <option value="delivered">{t('delivered')}</option>
      <option value="cancelled">{t('cancelled')}</option>
    </select></label>
    {err && <div className="error">{err}</div>}
    <button className="primary full" disabled={busy}>{busy ? t('saving') : t('saveOrder')}</button>
  </form></Modal>
}

function RepayModal({ debt, onClose, onSaved, money, t, currency }: any) {
  const [amount, setAmount] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const remaining = Number(debt.amount) - Number(debt.paid_amount)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const n = Number(amount)
    if (n <= 0 || n > remaining) { setErr(t('invalidAmount')); return }
    setBusy(true)
    const { error } = await supabase!.rpc('record_repayment', { p_debt_id: debt.id, p_amount: n })
    setBusy(false)
    if (error) setErr(error.message)
    else onSaved()
  }

  return <Modal title={t('repayment')} onClose={onClose}><form onSubmit={submit}>
    <div className="balance">{t('balance')} <b>{money(remaining)}</b></div>
    <label>{t('received')} ({currency})<input type="number" min="1" max={remaining} required value={amount} onChange={e => setAmount(e.target.value)} placeholder={t('receivedPlaceholder')} /></label>
    {err && <div className="error">{err}</div>}
    <button className="primary full" disabled={busy}>{busy ? t('saving') : t('confirmPayment')}</button>
  </form></Modal>
}

function Modal({ title, onClose, children }: any) {
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="modal">
      <div className="modal-head"><h2>{title}</h2><button onClick={onClose}><X /></button></div>
      {children}
    </div>
  </div>
}
