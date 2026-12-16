import { createFileRoute } from '@tanstack/react-router'
import { page } from '@whop/cli/pages'
import { App } from '../components/App'

export const Route = createFileRoute('/')({ staticData: page('pg_78e13b3a894a'), component: App, head: () => ({ meta: [{ title: 'Pulad Body · No-equipment home workouts' }] }) })
