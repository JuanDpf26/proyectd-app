import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { homeOf } from '../../lib/roles';
import { useSession } from '../../lib/session';

const schema = z.object({ email: z.string().trim().min(1, 'Escribe tu correo.').email('Escribe un correo válido.') });
type Form = z.infer<typeof schema>;

const GENERIC = 'No pudimos verificar tus datos. Intenta de nuevo.';
const DEMO = ['carla.ruiz', 'mateo.gil', 'helena.rojas', 'esteban.mora'].map((n) => `${n}@ejemplo.test`);

export default function LoginPage() {
  const { user, signIn, expired } = useSession();
  const [failed, setFailed] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });

  if (user) return <Navigate to={homeOf(user.role)} replace />;

  const onSubmit = handleSubmit(async ({ email }) => {
    setFailed(false);
    try { await signIn(email); } catch { setFailed(true); }
  });

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="border-b-[3px] border-b-wine bg-brand p-6 text-white">
          <h1 className="text-2xl font-extrabold">ProyecTD</h1>
          <p className="text-sm opacity-90">Documentación de proyectos, organizada y controlada.</p>
        </div>
        <form onSubmit={onSubmit} noValidate className="space-y-4 p-6">
          {expired && <p role="status" className="rounded-lg bg-tint p-3 text-sm">Tu sesión venció. Ingresa de nuevo.</p>}
          {failed && <p role="alert" className="rounded-lg bg-bad/10 p-3 text-sm text-bad">{GENERIC}</p>}
          <Field label="Correo" type="email" autoComplete="username" error={errors.email?.message} {...register('email')} />
          <Button type="submit" className="w-full" loading={isSubmitting}>Ingresar</Button>
          {import.meta.env.DEV && (
            <div className="space-y-1 border-t border-line pt-3">
              <p className="text-xs text-ink-soft">Ingreso de desarrollo (cuentas ficticias). En producción lo reemplaza Cognito con verificación en dos pasos.</p>
              <div className="flex flex-wrap gap-1">
                {DEMO.map((e) => (
                  <button key={e} type="button" onClick={() => setValue('email', e)} className="press min-h-11 rounded-lg border border-line px-2 text-xs hover:bg-tint">{e.split('@')[0]}</button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
