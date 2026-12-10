import dynamic from 'next/dynamic'

const NotionPage = dynamic(() => import('@/components/NotionPage'))

/**
 * 右侧栏的公告卡片（参考 AnZhiYu）：红色喇叭 + 「公告」，下面是 Notion 里公告页的正文，居中显示。
 * 公告页是文章库里 type=Notice、status=Published 的那一行，内容直接在 Notion 里改。
 */
const Announcement = ({ post }) => {
  if (!post?.blockMap) return null
  return (
    <div className='moli-notice moli-card wow fadeInUp lg:p-6 p-4'>
      <div className='moli-notice-title'>
        <i className='fas fa-bullhorn' aria-hidden='true' />
        公告
      </div>
      <div id='announcement-content'>
        <NotionPage post={post} />
      </div>
    </div>
  )
}

export default Announcement
