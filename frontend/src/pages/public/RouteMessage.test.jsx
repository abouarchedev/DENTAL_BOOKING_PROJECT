import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import RouteMessage from './RouteMessage'

afterEach(cleanup)

test('missing routes offer a link to return home', () => {
  render(<MemoryRouter><RouteMessage /></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Retour à l’accueil' }).getAttribute('href')).toBe('/')
})

test('forbidden routes identify the access restriction', () => {
  render(<MemoryRouter><RouteMessage forbidden /></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Accès non autorisé' })).toBeTruthy()
})
