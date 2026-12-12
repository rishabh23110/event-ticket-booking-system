import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import api from '../services/api';
import Home from './Home';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
  getErrorMessage: () => 'Could not load events.',
}));

describe('home page', () => {
  beforeEach(() => {
    localStorage.clear();
    api.get.mockResolvedValue({ data: { events: [{
      id: 1,
      event_code: 'MUSIC-01',
      name: 'Jazz in the Garden',
      description: 'An evening of jazz.',
      venue: 'The Greenhouse',
      category: 'Music',
      event_date: '2027-05-18T19:00:00.000Z',
      ticket_price: '24.00',
      total_seats: 80,
      available_seats: 80,
    }] } });
  });

  test('shows upcoming events returned by the API', async () => {
    render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><AuthProvider><Home /></AuthProvider></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Jazz in the Garden' })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/events');
  });
});
