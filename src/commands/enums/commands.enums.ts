import { CALLBACK_PREFIX, CONFIRM_DESICION } from '@commands/consts/commands.consts';

export enum CONFIRM_ACTION {
  EDIT = 'редактировать',
  CONFIRM = 'подтвердить',
  CANCEL = 'отмена',
  ADD_COMMENT = 'комментарий',
}

export enum SETUP_BOT_COMMANDS {
  START = 'start',
  ADDCOMPLETEDTASK = 'addcompleatedtask',
  ADDNEWTASK = 'addnewtask',
  ADDTASKCATEGORY = 'addtaskcategory',
  CANCEL = 'cancel',
}

// Команды со слешем
export enum MAIN_COMMANDS {
  START = '/start',
  ADDCOMPLETEDTASK = '/addcompleatedtask',
  ADDNEWTASK = '/addnewtask',
  ADDTASKCATEGORY = '/addtaskcategory',
  CANCEL = '/cancel',
}

// Команды без слеша
export enum TEXT_COMMANDS {
  ADDCOMPLETEDTASK = '✅ Добавить выполненную задачу',
  ADDNEWTASK = '🆕 Добавить новую задачу',
  ADDTASKCATEGORY = '📝 Добавить категорию задач',
  CANCEL = '❌ Отмена',
}

export enum TEXT_MESSAGES {
  // MAIN
  RESET_USER_STATE = '🔄 Давайте начнем сначала! Выберите действие:',
  NEW_ACTION = '🔥 Отлично, что еще вы хотите добавить?',
  UNKNOWN_CALLBACK = '❌ Неизвестный callback',
  UNKNOWN_COMMAND = '❌ Неизвестная команда',
  CRITICAL_ERROR = '❌ Критическая ошибка',
  COMMENT_ADDED = '✅ комментарий добавлен',
}

export enum CALLBACK_COMMANDS {
  CONFIRM = `${CONFIRM_DESICION}${CALLBACK_PREFIX}${CONFIRM_ACTION.CONFIRM}`,
  CANCEL = `${CONFIRM_DESICION}${CALLBACK_PREFIX}${CONFIRM_ACTION.CANCEL}`,
  EDIT = `${CONFIRM_DESICION}${CALLBACK_PREFIX}${CONFIRM_ACTION.EDIT}`,
  ADD_COMMENT = `${CONFIRM_DESICION}${CALLBACK_PREFIX}${CONFIRM_ACTION.ADD_COMMENT}`,
  CHOOSE_TASK_CATEGORY = `choose_task_category_`,
}
