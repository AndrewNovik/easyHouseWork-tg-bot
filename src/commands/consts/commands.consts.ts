import {
  CALLBACK_COMMANDS,
  CONFIRM_ACTION,
  SETUP_BOT_COMMANDS,
  TEXT_COMMANDS,
} from '@commands/enums';
import { BotCommand } from '@commands/interfaces';
import { TelegramInlineKeyboardInterface, TelegramReplyKeyboardInterface } from '@telegram-api';

export const USERS_ID = [396628436, 1009697451];

// PREFIXES
export const ID_PREFIX = 'id_';
export const CALLBACK_PREFIX = 'callback_';
export const CONFIRM_DESICION = 'confirm_desicion_';

export const startMenuReplyKeyboard: TelegramReplyKeyboardInterface = {
  keyboard: [
    [TEXT_COMMANDS.ADDCOMPLETEDTASK, TEXT_COMMANDS.ADDNEWTASK],
    [TEXT_COMMANDS.ADDTASKCATEGORY],
    [TEXT_COMMANDS.CANCEL],
  ],
  resize_keyboard: true,
  one_time_keyboard: true,
};

export const confirmInlineKeyboard: TelegramInlineKeyboardInterface = {
  inline_keyboard: [
    [
      {
        text: `✍️ ${CONFIRM_ACTION.EDIT}`,
        callback_data: `${CALLBACK_COMMANDS.EDIT}`,
      },
      {
        text: `❌ ${CONFIRM_ACTION.CANCEL}`,
        callback_data: `${CALLBACK_COMMANDS.CANCEL}`,
      },
      {
        text: `💬 ${CONFIRM_ACTION.ADD_COMMENT}`,
        callback_data: `${CALLBACK_COMMANDS.ADD_COMMENT}`,
      },
    ],
    [
      {
        text: `✅ ${CONFIRM_ACTION.CONFIRM}`,
        callback_data: `${CALLBACK_COMMANDS.CONFIRM}`,
      },
    ],
  ],
};

export const setupBotCommands: BotCommand[] = [
  {
    command: SETUP_BOT_COMMANDS.START,
    description: '👋 Начало работы с ботом',
  },
  {
    command: SETUP_BOT_COMMANDS.ADDCOMPLETEDTASK,
    description: '👋 Добавить выполненную задачу',
  },
  {
    command: SETUP_BOT_COMMANDS.ADDNEWTASK,
    description: '👋 Добавить новую задачу',
  },
  {
    command: SETUP_BOT_COMMANDS.ADDTASKCATEGORY,
    description: '👋 Добавить категорию задач',
  },
  {
    command: SETUP_BOT_COMMANDS.CANCEL,
    description: '❌ Отменить текущие действия',
  },
];