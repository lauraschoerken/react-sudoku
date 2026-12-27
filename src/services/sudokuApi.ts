import type { Board } from '@/models/components/Sudoku'
import type { Difficulty } from '@/models/utils/Difficulty'

type TimerMode = 'NORMAL' | 'COUNTDOWN'
export type GameStatus = 'IN_PROGRESS' | 'PAUSED' | 'WON' | 'LOST' | 'ABANDONED'

export interface GameSessionResponse {
	id: number
	puzzleId: number
	subgridSize: number
	gridSize: number
	difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT'
	initialBoard: Board
	currentBoard: Board
	status: GameStatus
	timerMode: 'NORMAL' | 'COUNTDOWN'
	countdownSeconds: number | null
	maxErrors: number | null
	errorWarningsEnabled: boolean
	notes: Record<string, number[]>
	errorCells: string[]
	hintedCells: string[]
	mistakes: number
	hintsUsed: number
	elapsedSeconds: number
	startedAt: string
	finishedAt: string | null
	dailyGame: boolean
	started: boolean
}

export interface UserResponse {
	id: number
	username: string
	email: string
	admin?: boolean
	avatar?: string | null
}

export interface UserSession {
	id: string
	userAgent: string | null
	createdAt: string
	lastSeenAt: string
	expiresAt: string
	current: boolean
}

export interface AuthResponse {
	token: string
	user: UserResponse
}

export interface UserStatsResponse {
	playedGames: number
	wonGames: number
	lostGames: number
	bestTimeSeconds: number
	worstTimeSeconds: number
	averageTimeSeconds: number
	totalMistakes: number
	totalHints: number
	byDifficulty: Record<string, StatsBreakdownResponse>
	byGridSize: Record<string, StatsBreakdownResponse>
}

export interface StatsBreakdownResponse {
	playedGames: number
	wonGames: number
	lostGames: number
	bestTimeSeconds: number
	averageTimeSeconds: number
	totalMistakes: number
	totalHints: number
}

export interface CalendarDayResponse {
	date: string
	completedGames: number
	pendingGames: number
	dailySudokuCompleted: boolean
	dailySudokuStarted: boolean
	dailySudokuStatus: GameStatus | null
	dailySudokuMistakes: number
}

export interface SudokuPuzzleResponse {
	id: number
	subgridSize: number
	gridSize: number
	difficulty: GameSessionResponse['difficulty']
	puzzle: Board
	solution: Board | null
}

export interface CellUpdateResponse {
	game: GameSessionResponse
	correct: boolean
	completed: boolean
}

export interface HintResponse {
	game: GameSessionResponse
	rowIndex: number
	colIndex: number
	value: number
}

export interface ValidateCellResponse {
	correct: boolean
	expectedValue: number
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'
export const AUTH_INVALID_EVENT = 'sudoku:auth-invalid'

let runtimeAuthToken: string | null | undefined

export class SudokuApiError extends Error {
	readonly status: number

	constructor(status: number, message = `Sudoku API error ${status}`) {
		super(message)
		this.name = 'SudokuApiError'
		this.status = status
	}
}

export const isAuthError = (error: unknown) =>
	error instanceof SudokuApiError && error.status === 401

const getAuthToken = () => {
	if (runtimeAuthToken !== undefined) return runtimeAuthToken
	try {
		const rawAuth = localStorage.getItem('auth')
		if (!rawAuth) return null
		return (JSON.parse(rawAuth) as { token?: string }).token ?? null
	} catch {
		return null
	}
}

export const setApiAuthToken = (token: string | null) => {
	runtimeAuthToken = token
}

const difficultyToApi = (difficulty: Difficulty): GameSessionResponse['difficulty'] => {
	if (difficulty <= 8) return 'EASY'
	if (difficulty <= 57) return 'MEDIUM'
	if (difficulty <= 65) return 'HARD'
	return 'EXPERT'
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
	const token = getAuthToken()
	const response = await fetch(`${API_BASE_URL}${path}`, {
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...init?.headers,
		},
		...init,
	})

	if (!response.ok) {
		const error = new SudokuApiError(response.status)
		if (token && isAuthError(error) && typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent(AUTH_INVALID_EVENT, { detail: { status: response.status } }))
		}
		throw error
	}
	if (response.status === 204) return undefined as T

	return response.json() as Promise<T>
}

export const createGame = (
	subgridSize: number,
	difficulty: Difficulty,
	options?: {
		userId?: number
		timerMode?: TimerMode
		countdownSeconds?: number
		maxErrors?: number
		errorWarningsEnabled?: boolean
	}
) =>
	request<GameSessionResponse>('/games', {
		method: 'POST',
		body: JSON.stringify({
			userId: options?.userId,
			subgridSize,
			difficulty: difficultyToApi(difficulty),
			timerMode: options?.timerMode ?? 'NORMAL',
			countdownSeconds: options?.countdownSeconds,
			maxErrors: options?.maxErrors,
			errorWarningsEnabled: options?.errorWarningsEnabled ?? false,
		}),
	})

export const createGameFromPuzzle = (
	puzzleId: number,
	subgridSize: number,
	difficulty: Difficulty,
	options?: {
		userId?: number
		timerMode?: TimerMode
		countdownSeconds?: number
		maxErrors?: number
		errorWarningsEnabled?: boolean
	}
) =>
	request<GameSessionResponse>(`/games/from-puzzle/${puzzleId}`, {
		method: 'POST',
		body: JSON.stringify({
			userId: options?.userId,
			subgridSize,
			difficulty: difficultyToApi(difficulty),
			timerMode: options?.timerMode ?? 'NORMAL',
			countdownSeconds: options?.countdownSeconds,
			maxErrors: options?.maxErrors,
			errorWarningsEnabled: options?.errorWarningsEnabled ?? false,
		}),
	})

export const getGame = (gameId: number) => request<GameSessionResponse>(`/games/${gameId}`)

export const getActiveGame = () => request<GameSessionResponse>('/games/active')

export const updateCell = (
	gameId: number,
	rowIndex: number,
	colIndex: number,
	value: number,
	elapsedSeconds?: number
) =>
	request<CellUpdateResponse>(`/games/${gameId}/cell`, {
		method: 'PATCH',
		body: JSON.stringify({ rowIndex, colIndex, value, elapsedSeconds }),
	})

export const requestHint = (gameId: number) =>
	request<HintResponse>(`/games/${gameId}/hint`, {
		method: 'POST',
	})

export const updateNotes = (gameId: number, rowIndex: number, colIndex: number, notes: number[]) =>
	request<GameSessionResponse>(`/games/${gameId}/notes`, {
		method: 'PATCH',
		body: JSON.stringify({ rowIndex, colIndex, notes }),
	})

export const validateCell = (gameId: number, rowIndex: number, colIndex: number, value: number) =>
	request<ValidateCellResponse>(`/games/${gameId}/validate`, {
		method: 'POST',
		body: JSON.stringify({ rowIndex, colIndex, value }),
	})

export const finishGame = (gameId: number, status: GameStatus, elapsedSeconds?: number) =>
	request<GameSessionResponse>(`/games/${gameId}/finish`, {
		method: 'POST',
		body: JSON.stringify({ status, elapsedSeconds }),
	})

export const pauseGame = (gameId: number, elapsedSeconds?: number) =>
	request<GameSessionResponse>(`/games/${gameId}/pause`, {
		method: 'POST',
		body: JSON.stringify({ elapsedSeconds }),
	})

export const resumeGame = (gameId: number) =>
	request<GameSessionResponse>(`/games/${gameId}/resume`, {
		method: 'POST',
	})

export const updateGameTime = (gameId: number, elapsedSeconds: number) =>
	request<GameSessionResponse>(`/games/${gameId}/time`, {
		method: 'PATCH',
		body: JSON.stringify({ elapsedSeconds }),
	})

export const updateGameSettings = (
	gameId: number,
	settings: {
		timerMode: TimerMode
		countdownSeconds?: number
		maxErrors?: number
		errorWarningsEnabled: boolean
	}
) =>
	request<GameSessionResponse>(`/games/${gameId}/settings`, {
		method: 'PATCH',
		body: JSON.stringify(settings),
	})

const gameTimeKey = (gameId: number) => `sudoku-game-time:${gameId}`

export const readStoredGameTime = (gameId: number) => {
	try {
		const rawValue = localStorage.getItem(gameTimeKey(gameId))
		if (rawValue === null) return null
		const value = Number(rawValue)
		return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null
	} catch {
		return null
	}
}

export const storeGameTime = (gameId: number, elapsedSeconds: number) => {
	try {
		localStorage.setItem(gameTimeKey(gameId), String(Math.max(0, Math.floor(elapsedSeconds))))
	} catch {
		// La copia local es una protección adicional para recargas rápidas.
	}
}

export const clearStoredGameTime = (gameId: number) => {
	try {
		localStorage.removeItem(gameTimeKey(gameId))
	} catch {
		// La limpieza local es opcional.
	}
}

export const persistGameTimeOnExit = (gameId: number, elapsedSeconds: number) => {
	const token = getAuthToken()
	void fetch(`${API_BASE_URL}/games/${gameId}/time`, {
		method: 'PATCH',
		keepalive: true,
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
		body: JSON.stringify({ elapsedSeconds }),
	}).catch(() => undefined)
}

export const resetGame = (gameId: number) =>
	request<GameSessionResponse>(`/games/${gameId}/reset`, {
		method: 'POST',
	})

export const createUser = (username: string, email: string, password: string) =>
	request<UserResponse>('/users', {
		method: 'POST',
		body: JSON.stringify({ username, email, password }),
	})

export const login = (identifier: string, password: string) =>
	request<AuthResponse>('/auth/login', {
		method: 'POST',
		body: JSON.stringify({ identifier, password }),
	})

export const logout = () => request<void>('/auth/logout', { method: 'POST' })

export const getSessions = () => request<UserSession[]>('/auth/sessions')

export const closeSession = (id: string) =>
	request<void>(`/auth/sessions/${id}`, { method: 'DELETE' })

export const closeOtherSessions = () =>
	request<{ closed: number }>('/auth/sessions', { method: 'DELETE' })

export const getUsers = () => request<UserResponse[]>('/admin/users')

export const updateUserAccess = (id: number, access: { username?: string; password?: string }) =>
	request<UserResponse>(`/admin/users/${id}/access`, {
		method: 'PUT',
		body: JSON.stringify(access),
	})

export const getCurrentUser = () => request<UserResponse>('/auth/me')

export const changePassword = (currentPassword: string, newPassword: string) =>
	request<void>('/auth/me/password', {
		method: 'PATCH',
		body: JSON.stringify({ currentPassword, newPassword }),
	})

export const updateProfile = (username: string, email: string, avatar?: string | null) =>
	request<AuthResponse>('/auth/me/profile', {
		method: 'PATCH',
		body: JSON.stringify({ username, email, avatar }),
	})

export const getTodayDailySudoku = () => request<SudokuPuzzleResponse>('/daily-sudoku/today')

export const generateSudoku = (subgridSize: number, difficulty: Difficulty) =>
	request<SudokuPuzzleResponse>('/sudokus/generate', {
		method: 'POST',
		body: JSON.stringify({ subgridSize, difficulty: difficultyToApi(difficulty) }),
	})

export const startDailySudoku = (
	date: string,
	options?: {
		timerMode?: TimerMode
		countdownSeconds?: number
		maxErrors?: number
		errorWarningsEnabled?: boolean
	},
	userId?: number
) => {
	const query = userId ? `?userId=${userId}` : ''
	return request<GameSessionResponse>(`/daily-sudoku/${date}/start${query}`, {
		method: 'POST',
		body: JSON.stringify({
			timerMode: options?.timerMode ?? 'NORMAL',
			countdownSeconds: options?.countdownSeconds,
			maxErrors: options?.maxErrors,
			errorWarningsEnabled: options?.errorWarningsEnabled ?? false,
		}),
	})
}

export const getDailySudokuResult = (date: string, userId?: number) => {
	const query = userId ? `?userId=${userId}` : ''
	return request<GameSessionResponse>(`/daily-sudoku/${date}/result${query}`)
}

export const resetDailySudoku = (date: string, userId?: number) => {
	const query = userId ? `?userId=${userId}` : ''
	return request<GameSessionResponse>(`/daily-sudoku/${date}/reset${query}`, { method: 'POST' })
}

export const getUserStats = (userId: number) => request<UserStatsResponse>(`/users/${userId}/stats`)

export const getUserCalendar = (userId: number, year: number, month: number) =>
	request<CalendarDayResponse[]>(`/users/${userId}/calendar?year=${year}&month=${month}`, { cache: 'no-store' })

export const getUserGames = (userId: number) =>
	request<GameSessionResponse[]>(`/users/${userId}/games`)

export const getMyStats = () => request<UserStatsResponse>('/users/me/stats')

export const getMyCalendar = (year: number, month: number) =>
	request<CalendarDayResponse[]>(`/users/me/calendar?year=${year}&month=${month}`, { cache: 'no-store' })

export const getMyGames = () => request<GameSessionResponse[]>('/users/me/games')

export const deleteMyGame = (sessionId: number) =>
	request<void>(`/users/me/games/${sessionId}`, { method: 'DELETE' })

export const getDailySudokuByDate = (date: string) =>
	request<SudokuPuzzleResponse>(`/daily-sudoku/${date}`)

export const generatePrintPack = (
	quantity: number,
	subgridSize: number,
	difficulty: Difficulty,
	includeSolutions: boolean
) =>
	request<SudokuPuzzleResponse[]>('/print/sudokus', {
		method: 'POST',
		body: JSON.stringify({
			quantity,
			subgridSize,
			difficulty: difficultyToApi(difficulty),
			includeSolutions,
		}),
	})
