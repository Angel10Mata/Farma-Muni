-- Políticas RLS estrictas para public.push_subscriptions
-- El envío en servidor usa service_role (createAdminClient), por lo que cada
-- usuario autenticado solo debe gestionar sus propias suscripciones.

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS seg_push_subscriptions_select ON public.push_subscriptions;
CREATE POLICY seg_push_subscriptions_select
  ON public.push_subscriptions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS seg_push_subscriptions_insert ON public.push_subscriptions;
CREATE POLICY seg_push_subscriptions_insert
  ON public.push_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS seg_push_subscriptions_update ON public.push_subscriptions;
CREATE POLICY seg_push_subscriptions_update
  ON public.push_subscriptions
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS seg_push_subscriptions_delete ON public.push_subscriptions;
CREATE POLICY seg_push_subscriptions_delete
  ON public.push_subscriptions
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Consulta de verificación (ejecutar en SQL Editor para revisar políticas activas)
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'push_subscriptions'
ORDER BY policyname;
