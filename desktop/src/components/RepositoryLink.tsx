import { GithubOutlined } from '@ant-design/icons';
import { App, Tooltip } from 'antd';
import { api } from '../api';
import { AsyncButton } from './AsyncButton';

export const repositoryUrl = 'https://github.com/zhangxiaowei6/db-aligner';

export function RepositoryLink() {
  const { message } = App.useApp();
  return (
    <Tooltip title="打开 GitHub 仓库" trigger={['hover', 'focus']}>
      <AsyncButton
        className="repository-link"
        href={repositoryUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="打开 GitHub 仓库"
        onClick={(event) => {
          if (!('__TAURI_INTERNALS__' in window)) return;
          event.preventDefault();
          return api('app.openRepository').catch(() => {
            void message.error('无法打开 GitHub 仓库，请稍后重试');
          });
        }}
        icon={<GithubOutlined aria-hidden />}
      />
    </Tooltip>
  );
}
