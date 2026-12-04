'use client'

import { useState } from 'react'
import { FiShare2, FiX } from 'react-icons/fi'
import { createBlogShareCreative, downloadBlogShareBlob } from '../lib/blog-social'

const shareUrl = (blog) =>
  `https://www.dcintelix.rw/blogs?article=${encodeURIComponent(blog.slug)}`

const shareCaption = (blog) =>
  `${blog.title}\n\n${blog.excerpt}\n\nRead more: ${shareUrl(blog)}\n\n#DCintelix #${blog.category.replace(/\s+/g, '')}`

export default function BlogSocialShare({ blog, admin = false }) {
  const [isOpen, setIsOpen] = useState(false)
  const [shareNotice, setShareNotice] = useState('')
  const [shareError, setShareError] = useState('')
  const [shareAction, setShareAction] = useState('')

  const openSharePanel = () => {
    setShareNotice('')
    setShareError('')
    setIsOpen(true)
  }

  const copyShareCaption = async () => {
    try {
      await navigator.clipboard.writeText(shareCaption(blog))
      setShareNotice('Caption and article link copied.')
      setShareError('')
    } catch (error) {
      console.error('Failed to copy blog caption:', error)
      setShareError('Caption could not be copied. Select and copy the text below.')
    }
  }

  const prepareSocialCreative = async (format, destination) => {
    setShareAction(destination)
    setShareNotice('')
    setShareError('')
    try {
      const blob = await createBlogShareCreative(blog, format)
      const safeTitle = blog.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
      const file = new File([blob], `dcintelix-${safeTitle || 'blog'}-${format}.png`, { type: 'image/png' })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareCaption(blog) })
        setShareNotice(`Share sheet completed for ${destination}.`)
      } else {
        downloadBlogShareBlob(blob, blog.title, format)
        setShareNotice(`Image downloaded. Upload it to ${destination} and use the caption below.`)
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        setShareNotice('Sharing cancelled.')
        return
      }
      console.error(`Failed to prepare ${destination} creative:`, error)
      setShareError(`The ${destination} creative could not be prepared. Please try again.`)
    } finally {
      setShareAction('')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openSharePanel}
        className={admin
          ? 'inline-flex items-center justify-center gap-2 rounded-lg border border-[#0D6D63]/30 px-3 py-2 text-sm font-medium text-[#0D6D63] transition-colors hover:bg-[#0D6D63]/5'
          : 'inline-flex items-center gap-2 rounded-lg bg-[#0D6D63] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5c53]'}
      >
        <FiShare2 className="h-4 w-4" /> {admin ? 'Share' : 'Share article'}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#0F172A]/60 p-3 sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="share-blog-title" className="mx-auto my-6 max-w-2xl rounded-2xl bg-white shadow-[0_25px_70px_rgba(15,23,42,0.25)]">
            <header className="flex items-start justify-between border-b border-[#E2E8F0] p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0D6D63]">Published article</p>
                <h2 id="share-blog-title" className="mt-1 text-xl font-bold text-[#0F172A]">Share this blog</h2>
                <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{blog.title}</p>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]" aria-label="Close sharing panel"><FiX className="h-5 w-5" /></button>
            </header>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="rounded-xl border border-[#0D6D63]/15 bg-[#0D6D63]/5 p-4">
                <h3 className="text-sm font-semibold text-[#0F172A]">WhatsApp link preview</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
                  WhatsApp reads the article&apos;s Open Graph title, summary and cover image when you share this published link.
                </p>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${blog.title}\n\n${blog.excerpt}\n\n${shareUrl(blog)}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0D6D63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5c53]"
                >
                  <FiShare2 className="h-4 w-4" /> Share article on WhatsApp
                </a>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">Instagram, Reels/Stories and TikTok</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
                  Prepare a DCintelix-branded image. On supported phones this opens the system share sheet; otherwise it downloads a PNG to upload in the app.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button type="button" disabled={Boolean(shareAction)} onClick={() => prepareSocialCreative('vertical', 'WhatsApp Status')} className="rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-left text-sm font-medium text-[#334155] hover:border-[#0D6D63] hover:text-[#0D6D63] disabled:opacity-50">
                    {shareAction === 'WhatsApp Status' ? 'Preparing…' : 'WhatsApp Status · 1080 × 1920'}
                  </button>
                  <button type="button" disabled={Boolean(shareAction)} onClick={() => prepareSocialCreative('feed', 'Instagram Feed')} className="rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-left text-sm font-medium text-[#334155] hover:border-[#0D6D63] hover:text-[#0D6D63] disabled:opacity-50">
                    {shareAction === 'Instagram Feed' ? 'Preparing…' : 'Instagram Feed · 1080 × 1080'}
                  </button>
                  <button type="button" disabled={Boolean(shareAction)} onClick={() => prepareSocialCreative('vertical', 'Instagram Reels / Stories')} className="rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-left text-sm font-medium text-[#334155] hover:border-[#0D6D63] hover:text-[#0D6D63] disabled:opacity-50">
                    {shareAction === 'Instagram Reels / Stories' ? 'Preparing…' : 'Instagram Reels / Stories · 1080 × 1920'}
                  </button>
                  <button type="button" disabled={Boolean(shareAction)} onClick={() => prepareSocialCreative('vertical', 'TikTok Post / Story')} className="rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-left text-sm font-medium text-[#334155] hover:border-[#0D6D63] hover:text-[#0D6D63] disabled:opacity-50">
                    {shareAction === 'TikTok Post / Story' ? 'Preparing…' : 'TikTok Post / Story · 1080 × 1920'}
                  </button>
                </div>
              </div>

              <label className="block text-sm font-medium text-[#334155]">
                Caption and article link
                <textarea readOnly rows={5} value={shareCaption(blog)} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-sm leading-6 text-[#475569]" />
              </label>
              {shareNotice && <p role="status" className="rounded-lg border border-[#0D6D63]/20 bg-[#0D6D63]/5 px-3 py-2.5 text-sm text-[#0D6D63]">{shareNotice}</p>}
              {shareError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{shareError}</p>}

              <footer className="flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:justify-between">
                <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]">Done</button>
                <button type="button" onClick={copyShareCaption} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D6D63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5c53]">
                  <FiShare2 className="h-4 w-4" /> Copy caption and link
                </button>
              </footer>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
