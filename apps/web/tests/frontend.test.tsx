import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSupabaseAuth = vi.hoisted(() => ({
  getSession: vi.fn(async () => ({ data: { session: { access_token: 'mock-jwt' } } })),
  getUser: vi.fn(async () => ({ data: { user: null } })),
  signInWithPassword: vi.fn(async () => ({ error: null })),
  signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
  signOut: vi.fn(async () => ({ error: null })),
}));

vi.mock('@/lib/supabase/client', () => ({
  createSupabaseBrowserClient: () => ({ auth: mockSupabaseAuth }),
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({ auth: mockSupabaseAuth }),
  createBrowserClient: () => ({ auth: mockSupabaseAuth }),
}));

import LandingPage from '@/app/(marketing)/page';
import DashboardPage from '@/app/(dashboard)/dashboard/page';
import DocumentsPage from '@/app/(dashboard)/documents/page';
import { LoginForm } from '@/components/auth/login-form';
import { SignupForm } from '@/components/auth/signup-form';
import { CitationList } from '@/components/chat/citation-badge';
import { ChatWorkspace } from '@/components/chat/chat-workspace';
import { apiRequest, ApiClientError } from '@/lib/api/client';
import { MAX_PDF_SIZE_BYTES, validatePdfFile } from '@/lib/validations/upload';
import { middleware } from '@/middleware';

describe('Readora Frontend Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockSupabaseAuth.getSession.mockResolvedValue({
      data: { session: { access_token: 'mock-jwt' } },
    });
  });

  it('1. renders the landing page with headline and primary CTAs', () => {
    render(<LandingPage />);
    expect(
      screen.getByRole('heading', { name: /Your documents hold answers\. Now you can find them\./i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Get Started/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Sign In/i }).length).toBeGreaterThan(0);
  });

  it('2. validates signup form inputs before calling Supabase', async () => {
    const user = userEvent.setup();
    render(<SignupForm />);

    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Password must be at least 8 characters/i)).toBeInTheDocument();
    expect(mockSupabaseAuth.signUp).not.toHaveBeenCalled();
  });

  it('3. validates login form inputs before calling Supabase', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/^Email$/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    expect(mockSupabaseAuth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('4. enforces protected route redirects in middleware', async () => {
    mockSupabaseAuth.getUser.mockResolvedValueOnce({ data: { user: null } });
    const unauthReq = new NextRequest('http://localhost:3000/dashboard');
    const unauthRes = await middleware(unauthReq);
    expect(unauthRes.status).toBe(307);
    expect(unauthRes.headers.get('location')).toContain('/login?next=%2Fdashboard');

    mockSupabaseAuth.getUser.mockResolvedValueOnce({
      data: { user: { id: 'user-1', email: 'test@example.com' } } as unknown as { user: null },
    });
    const authReq = new NextRequest('http://localhost:3000/login');
    const authRes = await middleware(authReq);
    expect(authRes.status).toBe(307);
    expect(authRes.headers.get('location')).toContain('/chat');
  });

  it('5. renders dashboard statistics from backend APIs', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/api/profile')) {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'ok',
            data: { profile: { id: 'u1', full_name: 'Alice Smith', email: 'a@test.com' } },
            requestId: 'req-1',
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/documents')) {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'ok',
            data: { items: [], pagination: { page: 1, limit: 5, total: 3, totalPages: 1 } },
            requestId: 'req-2',
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          message: 'ok',
          data: { items: [], pagination: { page: 1, limit: 5, total: 2, totalPages: 1 } },
          requestId: 'req-3',
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<DashboardPage />);
    expect(await screen.findByText(/Welcome back, Alice/i)).toBeInTheDocument();
    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(await screen.findByText('2')).toBeInTheDocument();
  });

  it('6. renders empty state in Document Library when user has no documents', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            success: true,
            message: 'ok',
            data: { items: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 } },
            requestId: 'req-4',
          }),
          { status: 200 },
        ),
      ),
    );

    render(<DocumentsPage />);
    expect(await screen.findByText(/No documents uploaded yet/i)).toBeInTheDocument();
  });

  it('7. validates PDF file type and size limits', () => {
    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    expect(validatePdfFile(txtFile)).toEqual({
      valid: false,
      error: 'Only PDF files (.pdf) are supported.',
    });

    const largePdf = new File(['%PDF-'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(largePdf, 'size', { value: MAX_PDF_SIZE_BYTES + 1 });
    expect(validatePdfFile(largePdf)).toEqual({
      valid: false,
      error: 'File size exceeds the 20 MB maximum upload limit.',
    });

    const validPdf = new File(['%PDF-1.4'], 'policy.pdf', { type: 'application/pdf' });
    expect(validatePdfFile(validPdf)).toEqual({ valid: true });
  });

  it('8. submits chat question to POST /api/chat and renders grounded answer with citations', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.endsWith('/api/chat') && init?.method === 'POST') {
          return new Response(
            JSON.stringify({
              success: true,
              message: 'Answer generated successfully',
              data: {
                conversationId: 'conv-new-1',
                userMessage: {
                  id: 'msg-u-1',
                  conversation_id: 'conv-new-1',
                  user_id: 'u1',
                  role: 'user',
                  content: 'What is the leave allowance?',
                  citations: [],
                  created_at: '2026-12-10T00:00:00.000Z',
                },
                message: {
                  id: 'msg-a-1',
                  conversation_id: 'conv-new-1',
                  user_id: 'u1',
                  role: 'assistant',
                  content: 'Employees receive 20 days of annual leave.',
                  citations: [
                    {
                      documentId: 'doc-1',
                      documentTitle: 'Handbook.pdf',
                      versionId: 'ver-2',
                      versionNumber: 2,
                      pageNumber: 3,
                      excerpt: 'Employees receive 20 days of annual leave.',
                    },
                  ],
                  created_at: '2026-12-10T00:00:01.000Z',
                },
              },
              requestId: 'req-5',
            }),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            message: 'ok',
            data: { items: [], pagination: { page: 1, limit: 30, total: 0, totalPages: 0 } },
            requestId: 'req-6',
          }),
          { status: 200 },
        );
      }),
    );

    render(<ChatWorkspace />);
    const textarea = screen.getByLabelText(/Ask a question/i);
    await user.type(textarea, 'What is the leave allowance?{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/Employees receive 20 days of annual leave\./i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Handbook\.pdf/i })).toHaveTextContent('Page 3');
  });

  it('9. renders clickable citations and displays source details dialog', async () => {
    const user = userEvent.setup();
    render(
      <CitationList
        citations={[
          {
            documentId: 'doc-123',
            documentTitle: 'HR_Policy.pdf',
            versionId: 'ver-2',
            versionNumber: 2,
            pageNumber: 7,
            excerpt: 'Employees receive 20 days of annual leave.',
          },
        ]}
      />,
    );

    const badge = screen.getByRole('button', { name: /HR_Policy\.pdf/i });
    expect(badge).toHaveTextContent('Page 7');

    await user.click(badge);
    expect(await screen.findByText(/Source Citation/i)).toBeInTheDocument();
    expect(screen.getByText(/Employees receive 20 days of annual leave\./i)).toBeInTheDocument();
  });

  it('10. handles API error responses consistently in apiRequest', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            success: false,
            message: 'Document not found',
            error: { code: 'DOCUMENT_NOT_FOUND' },
            requestId: 'req-err-1',
          }),
          { status: 404 },
        ),
      ),
    );

    await expect(apiRequest('/api/documents/missing')).rejects.toMatchObject({
      name: 'ApiClientError',
      statusCode: 404,
      code: 'DOCUMENT_NOT_FOUND',
      message: 'Document not found',
      requestId: 'req-err-1',
    } satisfies Partial<ApiClientError>);
  });

  it('11. sends selected versionId when querying a specific document version in chat', async () => {
    const user = userEvent.setup();
    const docId = '33333333-3333-4333-8333-333333333333';
    const v1Id = 'aaaa1111-1111-4111-8111-111111111111';
    const v2Id = 'bbbb2222-2222-4222-8222-222222222222';

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/documents')) {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'OK',
            requestId: 'req-docs',
            data: {
              items: [
                {
                  id: docId,
                  user_id: 'user-1',
                  title: 'Nexora Pack',
                  description: null,
                  active_version_id: v2Id,
                  processing_status: 'completed',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  active_version: {
                    id: v2Id,
                    document_id: docId,
                    version_number: 2,
                    storage_path: 'u/d/v2/n.pdf',
                    original_filename: 'n.pdf',
                    file_size: 100,
                    mime_type: 'application/pdf',
                    processing_status: 'completed',
                    error_message: null,
                    created_at: new Date().toISOString(),
                    activated_at: new Date().toISOString(),
                  },
                  versions: [
                    {
                      id: v1Id,
                      document_id: docId,
                      version_number: 1,
                      storage_path: 'u/d/v1/n.pdf',
                      original_filename: 'n.pdf',
                      file_size: 100,
                      mime_type: 'application/pdf',
                      processing_status: 'completed',
                      error_message: null,
                      created_at: new Date().toISOString(),
                      activated_at: new Date().toISOString(),
                    },
                    {
                      id: v2Id,
                      document_id: docId,
                      version_number: 2,
                      storage_path: 'u/d/v2/n.pdf',
                      original_filename: 'n.pdf',
                      file_size: 100,
                      mime_type: 'application/pdf',
                      processing_status: 'completed',
                      error_message: null,
                      created_at: new Date().toISOString(),
                      activated_at: new Date().toISOString(),
                    },
                  ],
                },
              ],
              pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
            },
          }),
          { status: 200 },
        );
      }

      if (url.includes('/api/conversations')) {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'OK',
            requestId: 'req-conv',
            data: {
              items: [],
              pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
            },
          }),
          { status: 200 },
        );
      }

      if (url.includes('/api/chat')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        expect(body).toMatchObject({
          question: 'What is the annual casual leave?',
          documentIds: [docId],
          versionId: v1Id,
        });
        return new Response(
          JSON.stringify({
            success: true,
            message: 'OK',
            requestId: 'req-chat',
            data: {
              conversationId: 'conv-v1',
              userMessage: {
                id: 'm-u-1',
                conversation_id: 'conv-v1',
                user_id: 'user-1',
                role: 'user',
                content: 'What is the annual casual leave?',
                citations: [],
                created_at: new Date().toISOString(),
              },
              message: {
                id: 'm-a-1',
                conversation_id: 'conv-v1',
                user_id: 'user-1',
                role: 'assistant',
                content: 'Annual casual leave is 12 days.',
                citations: [
                  {
                    documentId: docId,
                    documentTitle: 'Nexora Pack',
                    versionId: v1Id,
                    versionNumber: 1,
                    pageNumber: 1,
                  },
                ],
                created_at: new Date().toISOString(),
              },
            },
          }),
          { status: 200 },
        );
      }

      return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
    });

    vi.stubGlobal('fetch', fetchMock);
    render(<ChatWorkspace />);

    const select = await screen.findByLabelText(/Document context/i);
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Nexora Pack · v1/i })).toBeInTheDocument();
    });

    await user.selectOptions(select, `ver:${docId}:${v1Id}`);
    const textarea = screen.getByLabelText(/Ask a question/i);
    await user.type(textarea, 'What is the annual casual leave?{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/Annual casual leave is 12 days\./i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Nexora Pack/i })).toHaveTextContent('v1');
  });
});
