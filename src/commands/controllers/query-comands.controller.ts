import { StateManager, STATE_STEPS } from '@state';
import { MessageService } from '@messages';
import { GoogleSheetsService } from '@google-sheets';
import { CallbackQuery } from '@telegram-api';
import { AbstractClassService } from '@shared';
import { USERS_ID, CALLBACK_COMMANDS, CONFIRM_DESICION, CALLBACK_PREFIX, CONFIRM_ACTION, TEXT_MESSAGES } from '@commands';
import { QueryCommandsFacade } from './query-commands.facade';

export class QueryCommandsController implements AbstractClassService<QueryCommandsController> {
  private static instance: QueryCommandsController;
  private stateManager: StateManager;
  private messageService: MessageService;
  public readonly googleSheetsService: GoogleSheetsService;
  public readonly queryCommandsFacade: QueryCommandsFacade;

  private constructor() {
    this.stateManager = StateManager.getInstance();
    this.messageService = MessageService.getInstance();
    this.googleSheetsService = GoogleSheetsService.getInstance();
    this.queryCommandsFacade = QueryCommandsFacade.getInstance();
  }

  public static getInstance(): QueryCommandsController {
    if (!QueryCommandsController.instance) {
      QueryCommandsController.instance = new QueryCommandsController();
    }
    return QueryCommandsController.instance;
  }

  public handleQueryCommand(query: CallbackQuery): void {
    // Проверяем, что есть сообщение
    if (!query.message) {
      return;
    }

    if (!USERS_ID.includes(query.message.chat.id)) {
      this.messageService.sendText(query.message.chat.id, 'У вас нет доступа к этому боту');
      return;
    }

    const chatId = query.message.chat.id;
    const data = query.data;
    const firstName = query.from.first_name;

    if (!data) {
      this.messageService.sendText(chatId, TEXT_MESSAGES.UNKNOWN_CALLBACK);
      return;
    }

    // Ответ на callback - ОБЯЗАТЕЛЬНО в течение 10 секунд
    this.queryCommandsFacade.answerCallbackQuery(query.id);

    const state = this.stateManager.getUserState(chatId);

    // Выбор категории задачи
    if (data.startsWith(CALLBACK_COMMANDS.CHOOSE_TASK_CATEGORY)) {
      const categoryId = data.replace(CALLBACK_COMMANDS.CHOOSE_TASK_CATEGORY, '');
      this.queryCommandsFacade.handleChooseTaskCategory(chatId, categoryId, firstName, String(query.from.id));
      return;
    }

    // Обработка колбеков для подтверждения или отмены действий
    if (data.startsWith(CONFIRM_DESICION + CALLBACK_PREFIX)) {
      const action: CONFIRM_ACTION = data.replace(
        CONFIRM_DESICION + CALLBACK_PREFIX,
        '',
      ) as unknown as CONFIRM_ACTION;
      // Определяем степ, в котором находится пользователь
      switch (state?.step) {
        case STATE_STEPS.ADD_TRANSACTION_CONFIRM:
          switch (action) {
            case CONFIRM_ACTION.CONFIRM:
              this.queryCommandsFacade.handleConfirmTask(chatId, state);
              return;
            case CONFIRM_ACTION.CANCEL:
              this.queryCommandsFacade.handleCancelTask(chatId);
              return;
            case CONFIRM_ACTION.EDIT:
              this.queryCommandsFacade.handleEditTask(chatId, state);
              return;
            case CONFIRM_ACTION.ADD_COMMENT:
              this.queryCommandsFacade.handleAddCommentToTask(chatId);
              return;
          }
        case STATE_STEPS.ADD_CATEGORY_CONFIRM:
          // Определяем действие, которое выполнил пользователь в степе категории
          switch (action) {
            case CONFIRM_ACTION.CONFIRM:
              this.queryCommandsFacade.handleConfirmTaskCategory(chatId, state, firstName);
              return;
            case CONFIRM_ACTION.CANCEL:
              this.queryCommandsFacade.handleCancelTaskCategory(chatId);
              return;
            case CONFIRM_ACTION.EDIT:
              this.queryCommandsFacade.handleEditTaskCategory(chatId);
              return;
            case CONFIRM_ACTION.ADD_COMMENT:
              // В категориях задач дополнительный комментарий не используется
              return;
          }
        // Подтверждения для задач будут обрабатываться при выборе категории и вводе полей
      }
    }

    switch (data) {
      // нет дополнительных колбеков

      default:
        this.messageService.sendText(chatId, TEXT_MESSAGES.UNKNOWN_CALLBACK);
    }
  }
}
