import './AuthPage.scss'

import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { changePassword, getCurrentUser, login, logout, updateProfile } from '@/services/sudokuApi'
import { clearSession,setSession } from '@/store/features/auth/authSlice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'

import { SessionsPanel } from '../components/SessionsPanel'
import { UsersPanel } from '../components/UsersPanel'

const statusOf = (error: unknown) => (error as { status?: number }).status
const TOO_MANY = 'Demasiados intentos. Espera unos minutos.'

export const AuthPage = () => {
	const { t } = useTranslation('common')
	const avatarOptions = ['L', 'S', '★', '✦', '◆', '●']
	const dispatch = useAppDispatch()
	const session = useAppSelector((s) => s.auth)
	const [loginIdentifier, setLoginIdentifier] = useState('')
	const [loginPassword, setLoginPassword] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [checkingSession, setCheckingSession] = useState(false)
	const [currentPassword, setCurrentPassword] = useState('')
	const [newPassword, setNewPassword] = useState('')
	const [confirmPassword, setConfirmPassword] = useState('')
	const [changingPassword, setChangingPassword] = useState(false)
	const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)
	const accountUser = session.user
	const [profileUsername, setProfileUsername] = useState(accountUser?.username ?? '')
	const [profileEmail, setProfileEmail] = useState(accountUser?.email ?? '')
	const [profileAvatar, setProfileAvatar] = useState<string | null>(accountUser?.avatar ?? null)
	const [savingProfile, setSavingProfile] = useState(false)
	const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

	useEffect(() => {
		setProfileUsername(accountUser?.username ?? '')
		setProfileEmail(accountUser?.email ?? '')
		setProfileAvatar(accountUser?.avatar ?? null)
	}, [accountUser])

	const onLogin = async (event: FormEvent) => {
		event.preventDefault()
		setError(null)
		try {
			dispatch(setSession(await login(loginIdentifier.trim(), loginPassword)))
		} catch (requestError) {
			setError(statusOf(requestError) === 429 ? TOO_MANY : 'No se pudo iniciar sesión.')
		}
	}

	const onLogout = () => {
		// Se sale al momento; si no hay conexión, la sesión se puede cerrar luego desde otro dispositivo.
		void logout().catch(() => undefined)
		dispatch(clearSession())
	}

	const onValidateSession = async () => {
		if (!session.token) return
		setCheckingSession(true)
		setError(null)
		try {
			dispatch(setSession({ token: session.token, user: await getCurrentUser() }))
		} catch {
			dispatch(clearSession())
			setError('La sesión ya no es válida.')
		} finally {
			setCheckingSession(false)
		}
	}

	const onChangePassword = async (event: FormEvent) => {
		event.preventDefault()
		setError(null)
		setPasswordSuccess(null)
		if (newPassword !== confirmPassword) {
			setError('Las nuevas contraseñas no coinciden.')
			return
		}
		setChangingPassword(true)
		try {
			await changePassword(currentPassword, newPassword)
			setCurrentPassword('')
			setNewPassword('')
			setConfirmPassword('')
			setPasswordSuccess('Contraseña actualizada. Se han cerrado tus otras sesiones.')
		} catch {
			setError('No se pudo cambiar la contraseña. Comprueba tu contraseña actual.')
		} finally {
			setChangingPassword(false)
		}
	}

	const onUpdateProfile = async (event: FormEvent) => {
		event.preventDefault()
		setError(null)
		setProfileSuccess(null)
		setSavingProfile(true)
		try {
			dispatch(setSession(await updateProfile(profileUsername, profileEmail, profileAvatar)))
			setProfileSuccess('Perfil guardado correctamente.')
		} catch (requestError) {
			setError(statusOf(requestError) === 409 ? 'El usuario o el correo ya están en uso.' : 'No se pudo guardar el perfil.')
		} finally {
			setSavingProfile(false)
		}
	}

	return (
		<div className='auth-page'>
			<h1 className='page-title'>{t('account')}</h1>
			{accountUser && (
				<div className='account-layout'>
				<div className='panel account-profile'>
					<div className='account-avatar'>{accountUser.avatar ?? accountUser.username.slice(0, 1).toUpperCase()}</div>
					<span>
					Sesión iniciada como <strong>{accountUser.username}</strong>
					</span>
					<span className='muted'>{accountUser.email}</span>
					<button className='btn' onClick={onLogout}>
						Cerrar sesión
					</button>
					<button className='btn' disabled={checkingSession} onClick={onValidateSession}>
						{checkingSession ? 'Validando...' : 'Validar sesión'}
					</button>
				</div>
				<div className='account-forms'>
					<form className='panel form-stack' onSubmit={onUpdateProfile}>
						<h2>Editar perfil</h2>
						<label>Usuario<input maxLength={50} value={profileUsername} onChange={(event) => setProfileUsername(event.target.value)} required /></label>
						<label>Correo electrónico<input maxLength={120} type='email' value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} required /></label>
						<div className='avatar-picker'>
							<strong>Icono de cuenta</strong>
							<div className='avatar-picker__options'>
								{avatarOptions.map((avatar) => (
									<button aria-label={`Usar icono ${avatar}`} className={`user-avatar ${profileAvatar === avatar ? 'is-selected' : ''}`} onClick={() => setProfileAvatar(avatar)} type='button' key={avatar}>{avatar}</button>
								))}
							</div>
						</div>
						<button className='btn primary' disabled={savingProfile} type='submit'>{savingProfile ? 'Guardando...' : 'Guardar perfil'}</button>
						{profileSuccess && <p className='success-text'>{profileSuccess}</p>}
					</form>
					<form className='panel form-stack' onSubmit={onChangePassword}>
						<h2>Cambiar contraseña</h2>
						<label>Contraseña actual<input type='password' autoComplete='current-password' value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
						<label>Nueva contraseña<input type='password' autoComplete='new-password' value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
						<label>Repetir contraseña<input type='password' autoComplete='new-password' value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
						<button className='btn primary' disabled={changingPassword} type='submit'>
							{changingPassword ? 'Actualizando...' : 'Actualizar contraseña'}
						</button>
					</form>
					<SessionsPanel />
					{accountUser.admin && <UsersPanel ownId={accountUser.id} />}
				</div>
				</div>
			)}

			{!session.user && (
				<div className='auth-grid'>
					<form className='panel form-stack' onSubmit={onLogin}>
						<h2>Iniciar sesión</h2>
						<label>
							Usuario o email
							<input
								autoCapitalize='none'
								autoComplete='username'
								spellCheck={false}
								value={loginIdentifier}
								onChange={(e) => setLoginIdentifier(e.target.value)}
								required
							/>
						</label>
						<label>
							Contraseña
							<input
								type='password'
								autoComplete='current-password'
								value={loginPassword}
								onChange={(e) => setLoginPassword(e.target.value)}
								required
							/>
						</label>
						<button className='btn primary'>{t('enter')}</button>
						<small className='muted'>¿No tienes cuenta? Pídesela a quien administra.</small>
					</form>
				</div>
			)}

		{passwordSuccess && <p className='success-text'>{passwordSuccess}</p>}
		{error && <p className='error-text'>{error}</p>}
		</div>
	)
}
