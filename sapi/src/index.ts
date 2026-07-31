/**
 * @CHANGE_ME/sfmc-module-example — 示例模块
 *
 * 由 sfmc-module-template 生成。改名：
 *   node scripts/rename.mjs <kebab-id> --scope <npm-user> [--name 显示名]
 */

import { ModuleRegistry, type ModuleDescriptor } from "@sfmc-bds/sdk/module-loader";
import { Command, Msg, Permission } from "@sfmc-bds/sdk/sapi/runtime";

/** 与 sapi/manifest.json 的 id 一致（逻辑 id，非文件夹短名）。 */
export const MODULE_ID = "feature-example";

/** 命令权限名；rename 后变为 <configKey>.use。 */
export const PERM = "example.use";

function registerPermissions(): void {
  Permission.register(PERM, Permission.Any);
}

function registerCommands(): void {
  Command.register(
    "example",
    PERM,
    (player) => {
      if (!player) return;
      Msg.info("示例模块已就绪", player);
    },
    "示例命令",
    MODULE_ID
  );
}

function registerEvents(): void {
  /* 事件订阅放在本阶段，不要放进 init()。 */
}

function init(): void {
  /* TODO: 读 configs/<configKey>.json、注册 db 表、定时任务等。 */
}

function cleanup(): void {
  /* TODO: 取消事件订阅、关闭 handle、清理定时器。 */
}

export const DESCRIPTOR: ModuleDescriptor = {
  id: MODULE_ID,
  afterWorldLoad: false,
  lifecycle: {
    registerPermissions,
    registerCommands,
    registerEvents,
    init,
    cleanup,
  },
};

ModuleRegistry.register(DESCRIPTOR);
