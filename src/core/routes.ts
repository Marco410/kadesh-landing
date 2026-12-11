/**
 * Centralized routes for the application
 * All route paths should be defined here for consistency and easy maintenance
 */

export const Routes = {
  
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    /** «¿Olvidaste tu contraseña?»: pide el enlace por correo. `email` prefills the field. */
    forgotPassword: (email?: string): string =>
      email ? `/auth/recuperar?email=${encodeURIComponent(email)}` : '/auth/recuperar',
    /** Where the emailed link lands (kadesh-back `utils/auth/passwordReset.ts` builds it). */
    resetPassword: '/auth/restablecer',
  },
  // Home
  home: '/',
  
  // Navigation sections (anchors on home page)
  navigation: {
    lostAnimals: '#animales',
    zoneAlerts: '#alertas',
    events: '#eventos',
    howItWorks: '#como-funciona',
    firstHours: '#primeras-24-horas',
    stories: '#historias',
    veterinarians: '#veterinarias',
    donations: '#donaciones',
    faq: '#preguntas-frecuentes',
  },

  blog: {
    index: '/blog',
    post: (url: string): string => `/blog/${url}`,
    postImage: (url: string): string => `/blog/${url}/og`,
    unsubscribe: '/blog/desuscribirse',
  },

  novedades: '/novedades',
  roadmap: '/novedades#roadmap',
  advertise: '/anunciate',
  donations: '/donaciones',
  /** «Dame una patita»: its own page with the donor podium and the messages (not huellitas). */
  donationsWall: '/donaciones/muro',
  donationsDonors: '/donaciones/muro#donantes',
  
  // Landing
  landing: '/landing',
  
  // Legal
  terms: '/terminos',
  privacy: '/privacidad',
  contact: '/contacto',
  /** Borrar la cuenta (pública: Google Play la pide como «URL para borrar la cuenta»). */
  deleteAccount: '/eliminar-cuenta',
  /** Canal de WhatsApp de Kadesh Pet (redirige; ver `core/whatsappChannels.ts`). */
  channel: '/canal',
  
  // Profile (panel con sesión). Sin `tab` abre Inicio; cada vista es `?tab=<clave>`.
  profile: '/perfil',
  profileTab: (tab: string): string => `/perfil?tab=${tab}`,
  profileClinic: (clinicId: string, vista?: string): string =>
    `/perfil?tab=clinics&clinic=${encodeURIComponent(clinicId)}${vista ? `&vista=${vista}` : ''}`,
  profilePet: (petId: string): string => `/perfil?tab=pets&pet=${encodeURIComponent(petId)}`,
  /** Solicitudes de adopción que envió la persona; con `applicationId`, el detalle de una. */
  profileAdoptions: '/perfil?tab=adopciones',
  profileAdoption: (applicationId: string): string =>
    `/perfil?tab=adopciones&solicitud=${encodeURIComponent(applicationId)}`,
  /** Recibir una mascota con su código de traspaso (abre «Recibir con código» ya escrito). */
  profilePetsReceive: (code: string): string => `/perfil?tab=pets&codigo=${encodeURIComponent(code)}`,
  /** Espacio de rescate en el panel: sin `orgId` abre la lista; con él, la vista (`resumen` por defecto). */
  profileRescue: (orgId?: string, vista?: string): string =>
    orgId
      ? `/perfil?tab=rescate&org=${encodeURIComponent(orgId)}${vista ? `&vista=${vista}` : ''}`
      : '/perfil?tab=rescate',
  /** Ficha interna (cartilla) de un animal en el panel de su espacio de rescate. */
  profileRescuePet: (orgId: string, petId: string): string =>
    `/perfil?tab=rescate&org=${encodeURIComponent(orgId)}&vista=fichas&pet=${encodeURIComponent(petId)}`,
  /** Activar un espacio de rescate (asistente dentro del panel). */
  rescueActivate: '/perfil/rescate/activar',
  profileLead: (id: string): string => `/perfil/ventas/lead/${id}`,
  profileSyncLeads: '/perfil/ventas/obtener-clientes',
  profileAddSalesperson: '/perfil/ventas/agregar-vendedor',
  profilePlans: '/perfil/ventas/planes',
  profilePlanSubscribe: (planId: string): string => `/perfil/ventas/planes/suscripcion/${planId}`,
  profilePlanSubscriptionSuccess: "/perfil/ventas/planes/suscripcion/success",

  // Animals
  animals: {
    index: '/animales',
    new: '/animales/nuevo',
    /** Reportar a nombre de un espacio de rescate (el formulario preselecciona la organización). */
    newForRescue: (orgId: string, status = 'rescued'): string =>
      `/animales/nuevo?status=${encodeURIComponent(status)}&org=${encodeURIComponent(orgId)}`,
    detail: (slug: string): string => `/animales/${slug}`,
    edit: (slug: string): string => `/animales/${slug}/editar`,
    image: (slug: string): string => `/animales/${slug}/og`,
    /** Cartel para imprimir (fuera de `/animales/[slug]` para no heredar el layout de la ficha). */
    poster: (slug: string): string => `/cartel/${slug}`,
    /** Imagen 1080×1920 del cartel para historias. */
    story: (slug: string): string => `/cartel/${slug}/historia`,
    /** Enlace corto del QR: redirige a la ficha. */
    folio: (folio: number): string => `/f/${folio}`,
    /** «Vi una mascota perdida» del hero: el directorio con los perdidos y la pista para elegir cuál viste. */
    sightingSearch: '/animales?status=lost&avistamiento=1',
  },

  // Veterinaries (pet places)
  veterinaries: {
    index: '/veterinarias',
    register: '/veterinarias/registro',
    detail: (slug: string): string => `/veterinarias/${slug}`,
    book: (slug: string): string => `/veterinarias/${slug}?reservar=1`,
    image: (slug: string): string => `/veterinarias/${slug}/og`,
  },
  
  // Events (campañas, jornadas, ferias de adopción)
  events: {
    index: '/eventos',
    new: '/eventos/nuevo',
    detail: (slug: string): string => `/eventos/${slug}`,
    edit: (slug: string): string => `/eventos/${slug}/editar`,
    image: (slug: string): string => `/eventos/${slug}/og`,
    calendar: (slug: string): string => `/eventos/${slug}/calendario`,
    /** Página de un estado o municipio: `/eventos/en/michoacan` o `/eventos/en/michoacan/morelia`. */
    place: (stateSlug: string, cityKey?: string | null): string =>
      cityKey ? `/eventos/en/${stateSlug}/${cityKey}` : `/eventos/en/${stateSlug}`,
    /** «Mis eventos» en el panel. */
    mine: '/perfil?tab=events',
  },

  // Tienda de Kadesh Pet: productos propios y enlaces de afiliado.
  store: {
    index: '/tienda',
    product: (slug: string): string => `/tienda/${slug}`,
    /** Stable cover of a product, for share cards and JSON-LD. */
    productImage: (slug: string): string => `/tienda/${slug}/og`,
    cart: '/tienda/carrito',
    checkout: '/tienda/pagar',
    /** «Lista de deseos» en el panel. */
    wishlist: '/perfil?tab=deseos',
    /** «Pedidos» en el panel. */
    orders: '/perfil?tab=pedidos',
    order: (number: string): string => `/perfil?tab=pedidos&pedido=${encodeURIComponent(number)}`,
    /** «Pedidos recurrentes» en el panel. */
    subscriptions: '/perfil?tab=recurrentes',
    subscription: (id: string): string => `/perfil?tab=recurrentes&recurrente=${encodeURIComponent(id)}`,
    /**
     * New recurring order. `petId` ties it to a pet; `variantId` starts it with that product;
     * `fromCart` starts it with the lines of the cart.
     */
    newSubscription: (options: { petId?: string | null; variantId?: string | null; fromCart?: boolean } = {}): string => {
      const params = new URLSearchParams({ tab: 'recurrentes', recurrente: 'nuevo' });
      if (options.petId) params.set('mascota', options.petId);
      if (options.variantId) params.set('variante', options.variantId);
      if (options.fromCart) params.set('desde', 'carrito');
      return `/perfil?${params.toString()}`;
    },
  },

  // Espacios de rescate (rescatistas, refugios, hogares temporales, colectivos). Solo los verificados.
  organizations: {
    index: '/organizaciones',
    detail: (slug: string): string => `/organizaciones/${slug}`,
    image: (slug: string): string => `/organizaciones/${slug}/og`,
  },
  /** Aliados KADESH: espacios de rescate que destacamos en la portada. */
  allies: '/aliados',
  /** Quién apoya más: ranking público de huellitas (este mes y de siempre). */
  ranking: '/ranking',
  /** «Ya volvieron a casa»: todos los casos cerrados con hogar, paginados (`?pagina=2`). */
  reunions: '/reencuentros',
  /** Perfil público de una persona (nivel, reportes, eventos, espacios y clínicas). */
  publicProfile: (username: string): string => `/u/${encodeURIComponent(username)}`,

  // Notifications (campana y alertas de zona)
  notifications: {
    index: '/notificaciones',
    alerts: '/notificaciones/alertas',
    /** Ajustes de avisos: WhatsApp (general y por tipo) y acceso a las alertas de zona. */
    settings: '/notificaciones/ajustes',
  },

  // About
  conocenos: '/conocenos',
  
} as const;
