import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'

import type { UserResponse } from '@/services/sudokuApi'
import { createUser, getUsers, updateUserAccess } from '@/services/sudokuApi'

interface UsersPanelProps {
	ownId: number
}

export const UsersPanel = ({ ownId }: UsersPanelProps) => {
	const [users, setUsers] = useState<UserResponse[]>([])
	const [selected, setSelected] = useState<UserResponse | null>(null)
	const [username, setUsername] = useState('')
	const [password, setPassword] = useState('')
	const [creating, setCreating] = useState(false)
	const [email, setEmail] = useState('')
	const [saving, setSaving] = useState(false)
	const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

	useEffect(() => {
		void getUsers()
			.then(setUsers)
			.catch(() => setMessage({ ok: false, text: 'No se pudieron cargar las cuentas.' }))
	}, [])

	const toggleCreate = () => {
		select(null)
		setEmail('')
		setCreating(!creating)
	}

	const onCreate = async (event: FormEvent) => {
		event.preventDefault()
		setSaving(true)
		setMessage(null)
		try {
			const saved = await createUser(username.trim(), email.trim(), password)
			setUsers((current) => [...current, saved])
			toggleCreate()
			setMessage({ ok: true, text: `Cuenta de ${saved.username} creada.` })
		} catch (error) {
			const repeated = (error as { status?: number }).status === 409
			setMessage({ ok: false, text: repeated ? 'El usuario o el correo ya están en uso.' : 'No se pudo crear la cuenta.' })
		} finally {
			setSaving(false)
		}
	}

	const select = (user: UserResponse | null) => {
		setCreating(false)
		setSelected(user)
		setUsername(user?.username ?? '')
		setPassword('')
		setMessage(null)
	}

	const onSave = async (event: FormEvent) => {
		event.preventDefault()
		if (!selected) return
		setSaving(true)
		setMessage(null)
		try {
			const saved = await updateUserAccess(selected.id, {
				...(username.trim() !== selected.username && { username: username.trim() }),
				...(password && { password }),
			})
			setUsers((current) => current.map((user) => (user.id === saved.id ? saved : user)))
			select(null)
			setMessage({ ok: true, text: `Acceso de ${saved.username} actualizado.` })
		} catch (error) {
			const repeated = (error as { status?: number }).status === 409
			setMessage({ ok: false, text: repeated ? 'Ese usuario ya existe.' : 'No se pudo actualizar el acceso.' })
		} finally {
			setSaving(false)
		}
	}

	return (
		<section className='panel form-stack'>
			<h2>Cuentas</h2>
			<p className='muted'>Crea cuentas o cambia el usuario o la contraseña de otra persona. La anterior no se puede ver.</p>
			<ul className='access-list'>
				{users
					.filter((user) => user.id !== ownId)
					.map((user) => (
						<li key={user.id}>
							<span>
								<strong>{user.username}</strong>
								<small className='muted'>{user.email}</small>
							</span>
							<button
								className='btn compact'
								onClick={() => select(selected?.id === user.id ? null : user)}
								type='button'>
								{selected?.id === user.id ? 'Cancelar' : 'Cambiar acceso'}
							</button>
						</li>
					))}
			</ul>
			{users.length === 1 && <p className='muted'>No hay más cuentas.</p>}
			<button aria-expanded={creating} className='btn' onClick={toggleCreate} type='button'>
				{creating ? 'Cancelar' : 'Crear cuenta'}
			</button>
			{creating && (
				<form className='form-stack' onSubmit={(event) => void onCreate(event)}>
					<label>
						Usuario
						<input autoCapitalize='none' autoComplete='off' maxLength={50} value={username} onChange={(event) => setUsername(event.target.value)} required />
					</label>
					<label>
						Correo electrónico
						<input autoComplete='off' maxLength={120} type='email' value={email} onChange={(event) => setEmail(event.target.value)} required />
					</label>
					<label>
						Contraseña
						<input autoComplete='new-password' type='password' value={password} onChange={(event) => setPassword(event.target.value)} required />
					</label>
					<button className='btn primary' disabled={saving} type='submit'>
						{saving ? 'Guardando...' : 'Crear cuenta'}
					</button>
				</form>
			)}
			{selected && (
				<form className='form-stack' onSubmit={(event) => void onSave(event)}>
					<label>
						Usuario
						<input maxLength={50} value={username} onChange={(event) => setUsername(event.target.value)} required />
					</label>
					<label>
						Contraseña nueva
						<input
							autoComplete='new-password'
							type='password'
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					</label>
					<small className='muted'>Vacía, no cambia. Al cambiarla se cierran sus sesiones.</small>
					<button
						className='btn primary'
						disabled={saving || (!password && username.trim() === selected.username)}
						type='submit'>
						{saving ? 'Guardando...' : 'Guardar'}
					</button>
				</form>
			)}
			{message && <p className={message.ok ? 'success-text' : 'error-text'} role='status'>{message.text}</p>}
		</section>
	)
}
