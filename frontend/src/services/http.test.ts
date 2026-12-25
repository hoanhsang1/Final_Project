import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'

import { createQueryClient } from '@/app/providers'
import { api, ApiDeploymentMismatchError } from '@/services/http'

const originalAdapter = api.defaults.adapter

afterEach(() => {
  api.defaults.adapter = originalAdapter
})

function respond(config: InternalAxiosRequestConfig, data: unknown, status = 200): Promise<AxiosResponse> {
  return Promise.resolve({ data, status, statusText: 'OK', headers: {}, config })
}

function fail(config: InternalAxiosRequestConfig, data: unknown, status: number): Promise<never> {
  const response = { data, status, statusText: 'Error', headers: {}, config } as AxiosResponse
  return Promise.reject(new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response))
}

describe('phát hiện API không khớp triển khai', () => {
  it('báo lỗi rõ khi path API trả HTML (Vercel SPA fallback/thiếu rewrite)', async () => {
    api.defaults.adapter = (config) => respond(config, '<!doctype html><html></html>')

    await expect(api.get('/api/v1/modules/status')).rejects.toBeInstanceOf(ApiDeploymentMismatchError)
  })

  it('giữ nguyên lỗi 404 JSON để trang hiển thị đúng lỗi nghiệp vụ', async () => {
    api.defaults.adapter = (config) => fail(config, { status: 404 }, 404)

    const error = await api.get('/transfer-requests/inbox').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(AxiosError)
    expect(error).not.toBeInstanceOf(ApiDeploymentMismatchError)
  })

  it('không thử lại 4xx nhưng vẫn thử lại lỗi mạng/5xx một lần', () => {
    const retry = createQueryClient().getDefaultOptions().queries?.retry as (
      count: number,
      error: unknown,
    ) => boolean

    expect(retry(0, { isAxiosError: true, response: { status: 404 } })).toBe(false)
    expect(retry(0, { isAxiosError: true, response: { status: 403 } })).toBe(false)
    expect(retry(0, { isAxiosError: true, response: { status: 503 } })).toBe(true)
    expect(retry(1, { isAxiosError: true, response: { status: 503 } })).toBe(false)
    expect(retry(0, new Error('network'))).toBe(true)
  })

  it('không gửi Authorization header hết hạn khi gọi /api/v1/auth/refresh và retry thành công', async () => {
    const { useSessionStore } = await import('@/stores/session-store')
    const toBase64Url = (obj: object) =>
      btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    const header = toBase64Url({ alg: 'HS256', typ: 'JWT' })
    const makeJwt = (expOffsetSec: number) => {
      const payload = toBase64Url({
        sub: 'u1',
        username: 'owner',
        roles: ['OWNER'],
        exp: Math.floor(Date.now() / 1000) + expOffsetSec,
      })
      return `${header}.${payload}.sig`
    }

    const expiredJwt = makeJwt(-60)
    const freshJwt = makeJwt(900)
    useSessionStore.setState({
      status: 'authenticated',
      accessToken: expiredJwt,
      refreshToken: 'refresh-old',
      session: {
        user: { id: 'u1', username: 'owner', mustChangePassword: false, organizationId: 'o1', departmentId: null },
        roles: ['OWNER'],
        permissions: [],
        permissionScopes: {},
        delegatedPermissions: [],
        modules: [],
      },
    })

    let refreshAuthHeader: unknown = 'UNSET'
    api.defaults.adapter = (config) => {
      if (config.url === '/api/v1/auth/refresh') {
        refreshAuthHeader = config.headers?.get('Authorization')
        return respond(config, {
          accessToken: freshJwt,
          refreshToken: 'refresh-new',
          tokenType: 'Bearer',
          expiresIn: 900,
        })
      }
      if (config.headers?.get('Authorization') === `Bearer ${expiredJwt}`) {
        return fail(config, { code: 'UNAUTHENTICATED' }, 401)
      }
      return respond(config, { ok: true })
    }

    const res = await api.get('/api/v1/organizations/my')
    expect(res.data).toEqual({ ok: true })
    expect(refreshAuthHeader).toBeUndefined()
    expect(useSessionStore.getState().accessToken).toBe(freshJwt)
    expect(useSessionStore.getState().refreshToken).toBe('refresh-new')
  })
})
