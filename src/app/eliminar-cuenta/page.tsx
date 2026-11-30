import type { Metadata } from "next";
import Link from "next/link";
import { Navigation, Footer } from "kadesh/components/layout";
import { DeleteAccountForm, DELETED_DATA, KEPT_DATA } from "kadesh/components/account-deletion";
import { Routes } from "kadesh/core/routes";

const TITLE = "Eliminar tu cuenta";
const DESCRIPTION =
  "Cómo eliminar tu cuenta de KADESH Pet desde la web o la app: qué datos se borran, qué se conserva y cómo pedirlo sin instalar la app.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: `${TITLE} | KADESH`,
    description: DESCRIPTION,
    url: Routes.deleteAccount,
    siteName: "KADESH",
    locale: "es_MX",
    type: "website",
  },
  alternates: { canonical: Routes.deleteAccount },
};

/** Public page Google Play uses as the account deletion URL; works with and without a session. */
export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-[#f5f5f5] dark:bg-[#0a0a0a]">
      <Navigation />
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-3xl bg-white p-6 shadow-sm sm:p-10 dark:bg-[#121212]">
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl dark:text-white">{TITLE}</h1>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
            Puedes eliminar tu cuenta de KADESH Pet aquí mismo o desde la app (Perfil &gt; Ajustes &gt;
            Cuenta &gt; Eliminar mi cuenta). <strong className="text-gray-900 dark:text-white">No se puede deshacer.</strong>
          </p>

          <h2 className="mt-8 text-lg font-bold text-gray-900 dark:text-white">Qué se borra</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700 dark:text-gray-300">
            {DELETED_DATA.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2 className="mt-6 text-lg font-bold text-gray-900 dark:text-white">Qué se conserva</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700 dark:text-gray-300">
            {KEPT_DATA.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <div className="mt-8">
            <DeleteAccountForm />
          </div>

          <p className="mt-6 text-sm text-gray-600 dark:text-gray-400">
            ¿No puedes iniciar sesión? Escríbenos desde{" "}
            <Link href={Routes.contact} className="font-medium text-orange-600 hover:underline dark:text-orange-400">
              Contacto
            </Link>{" "}
            con el correo de tu cuenta y la eliminamos por ti.
          </p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
