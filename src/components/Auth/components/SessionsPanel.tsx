import { useCallback, useEffect, useState } from 'react'

import type { UserSession } from '@/services/sudokuApi'
import { closeOtherSessions, closeSession, getSessions } from '@/services/sudokuApi'
import { describeDevice } from '@/utils/describeDevice'

export const SessionsPanel = () => {
	const [sessions, setSessions] = useState<UserSession[]>([])
	const [message, setMessage] = useState<string | null>(null)
	const [busy, setBusy] = useState(false)

	const load = useCallback(async () => {
		try {
			setSessions(await getSessions())
		} catch {
			setMessage('No se pudieron cargar tus sesiones.')
		}
	}, [])

	useEffect(() => {
		void load()
	}, [load])

	const run = async (action: () => Promise<unknown>) => {
		setBusy(true)
		setMessage(null)
		try {
			await action()
		} catch {
			setMessage('No se pudo cerrar la sesión.')
		}
		await load()
		setBusy(false)
	}

	return (
		<section className='panel form-stack'>
			<h2>Sesiones</h2>
			<p className='muted'>Dispositivos donde has entrado. Cada sesión dura un año.</p>
			<ul className='access-list'>
				{sessions.map((session) => (
					<li key={session.id}>
						<span>
							<strong>{describeDevice(session.userAgent) ?? 'Dispositivo desconocido'}</strong>
							<small className='muted'>
								{session.current
									? 'Este dispositivo'
									: `Último uso: ${new Date(session.lastSeenAt).toLocaleString('es-ES')}`}
							</small>
						</span>
						{!session.current && (
							<button
								className='btn compact'
								disabled={busy}
								onClick={() => void run(() => closeSession(session.id))}
								type='button'>
								Cerrar
							</button>
						)}
					</li>
				))}
			</ul>
			{sessions.length > 1 && (
				<button className='btn' disabled={busy} onClick={() => void run(closeOtherSessions)} type='button'>
					Cerrar las demás sesiones
				</button>
			)}
			{message && <p className='error-text' role='alert'>{message}</p>}
		</section>
	)
}
