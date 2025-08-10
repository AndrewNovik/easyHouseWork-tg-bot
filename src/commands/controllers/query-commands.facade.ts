import { AbstractClassService } from '@shared/abstract-class.service';
import { StateManager, UserStateInterface, STATE_STEPS } from '@state';
import { MessageService } from '@messages/services/message.service';
import { GoogleSheetsService } from '@google-sheets/services';
import { TEXT_MESSAGES } from '@commands/enums';
import { TaskCategory } from '@google-sheets/interfaces';
import { startMenuReplyKeyboard, USERS_ID } from '@commands/consts';
import { CommandService } from '@commands/services';
import { getAdminId, getApiUrl, getToken } from '@shared';

export class QueryCommandsFacade implements AbstractClassService<QueryCommandsFacade> {
  private static instance: QueryCommandsFacade;
  private readonly stateManager: StateManager;
  private readonly messageService: MessageService;
  private readonly googleSheetsService: GoogleSheetsService;
  private readonly commandService: CommandService;

  private constructor() {
    this.stateManager = StateManager.getInstance();
    this.messageService = MessageService.getInstance();
    this.googleSheetsService = GoogleSheetsService.getInstance();
    this.commandService = CommandService.getInstance();
  }

  public static getInstance(): QueryCommandsFacade {
    if (!QueryCommandsFacade.instance) {
      QueryCommandsFacade.instance = new QueryCommandsFacade();
    }
    return QueryCommandsFacade.instance;
  }

  public answerCallbackQuery(callbackQueryId: string): any {
    const url = `${getApiUrl()}${getToken()}/answerCallbackQuery`;

    const payload = {
      callback_query_id: callbackQueryId,
    };

    const options: GoogleAppsScript.URL_Fetch.URLFetchRequestOptions = {
      method: 'post',
      headers: {
        'Content-Type': 'application/json',
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    };

    try {
      const response = UrlFetchApp.fetch(url, options);
      const result = JSON.parse(response.getContentText());

      return result;
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `${TEXT_MESSAGES.CRITICAL_ERROR}: ${error instanceof Error ? error.message : String(error)}`,
      );

      return { ok: false, description: error instanceof Error ? error.message : String(error) };
    }
  }

  public handleChooseTaskCategory(chatId: number, categoryId: string, executorName: string, executorId: string): void {
    try {
      const category = this.googleSheetsService.getTaskCategoryById(categoryId);
      if (!category) {
        this.messageService.sendText(chatId, '❌ Категория задач не найдена');
        return;
      }
      this.stateManager.updateUserStateData(chatId, {
        taskCategory: category,
        executorName,
        executorId,
      });
      // Если у категории есть частота, дедлайн вычисляем автоматически, комментарий далее
      if (category.frequency && category.frequency.trim().length > 0) {
        this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_TRANSACTION_COMMENT);
        this.messageService.sendText(chatId, `💬 Введите комментарий к задаче (или '-' чтобы оставить пустым):`);
      } else {
        // Иначе просим ввести дедлайн вручную (используем ADD_TRANSACTION_AMOUNT как переиспользуемый степ)
        this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_TRANSACTION_AMOUNT);
        this.messageService.sendText(chatId, `⏱ Введите дедлайн (в формате таймстемпа миллисекунд, либо '-' если не нужен):`);
      }
    } catch (error) {
      this.messageService.sendText(
        chatId,
        `❌ Ошибка выбора категории задачи: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // Accounts flow removed

  public handleConfirmTask(chatId: number, state: UserStateInterface): void {
    try {
      const data = state.data as {
        taskCategory: TaskCategory;
        executorName: string;
        executorId: string;
        insteadOf?: string;
        comment?: string;
        deadline?: string;
      };
      if (!data || !data.taskCategory || !data.executorId || !data.executorName) {
        this.messageService.sendText(chatId, '❌ Не удалось добавить задачу');
        this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
        this.messageService.sendReplyMarkup(chatId, TEXT_MESSAGES.RESET_USER_STATE, startMenuReplyKeyboard);
        return;
      }

      // dateOfCompletion = 00:00:00 текущего дня (таймстемп строки)
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime().toString();

      // Если у категории есть частота — дедлайн = startOfDay + frequency; иначе берем введенный пользователем
      let deadline = '';
      if (data.taskCategory.frequency && data.taskCategory.frequency.trim().length > 0) {
        const freq = Number(data.taskCategory.frequency);
        deadline = isFinite(freq) ? (Number(startOfDay) + freq).toString() : '';
      } else if (data.deadline) {
        deadline = data.deadline;
      }

      const onTime = deadline && Number(startOfDay) <= Number(deadline) ? 'true' : 'false';
      const task = this.googleSheetsService.addTask(
        data.taskCategory.name,
        startOfDay,
        data.executorName,
        data.executorId,
        data.insteadOf || '',
        onTime,
        deadline || '',
        data.comment || '',
      );

      if (task) {
        USERS_ID.forEach((id) => {
          this.messageService.sendText(
            id,
            `✅ ${data.executorName} отметил выполнение задачи: ${data.taskCategory.name}${deadline ? `, дедлайн: ${deadline}` : ''}${data.comment ? `\nКомментарий: ${data.comment}` : ''}`,
          );
        });
      } else {
        this.messageService.sendText(chatId, '❌ Не удалось записать задачу в таблицу');
      }
      this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
      this.messageService.sendReplyMarkup(chatId, TEXT_MESSAGES.NEW_ACTION, startMenuReplyKeyboard);
    } catch (error) {
      this.messageService.sendText(
        chatId,
        `❌ Ошибка при подтверждении задачи: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
      this.messageService.sendReplyMarkup(chatId, TEXT_MESSAGES.RESET_USER_STATE, startMenuReplyKeyboard);
    }
  }

  public handleCancelTask(chatId: number): void {
    this.messageService.sendText(chatId, '❌ Добавление задачи отменено');
    this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
    this.messageService.sendReplyMarkup(chatId, TEXT_MESSAGES.RESET_USER_STATE, startMenuReplyKeyboard);
  }

  public handleEditTask(chatId: number, state: UserStateInterface): void {
    this.messageService.sendText(chatId, "📝 Введите новый дедлайн (или '-')");
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_TRANSACTION_AMOUNT);
  }

  public handleAddCommentToTask(chatId: number): void {
    this.messageService.sendText(chatId, '📝 Введите комментарий к задаче:');
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_TRANSACTION_COMMENT);
  }

  // No types for task categories

  public handleConfirmTaskCategory(chatId: number, state: UserStateInterface, firstName: string): void {
    try {
      const data = state.data;

      if (!data) {
        this.messageService.sendText(chatId, '❌ Категория не добавлена');
        this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
        this.messageService.sendReplyMarkup(
          chatId,
          TEXT_MESSAGES.RESET_USER_STATE,
          startMenuReplyKeyboard,
        );
        return;
      }

      const { categoryName, categoryFrequency, categoryEmoji } = data as {
        categoryName: string;
        categoryFrequency: string;
        categoryEmoji: string;
      };

      // Проверяем наличие всех необходимых данных
      if (!categoryName || !categoryEmoji) {
        this.messageService.sendText(chatId, '❌ Категория не добавлена');
        this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
        this.messageService.sendReplyMarkup(
          chatId,
          TEXT_MESSAGES.RESET_USER_STATE,
          startMenuReplyKeyboard,
        );
        return;
      }

      const created = this.googleSheetsService.addTaskCategory(categoryName, categoryFrequency || '', categoryEmoji);
      if (created) {
        USERS_ID.forEach((id) => {
          this.messageService.sendText(id, `✅ ${firstName} добавил новую категорию задачи: ${categoryEmoji} ${categoryName}${categoryFrequency ? ` (каждые ${categoryFrequency} мс)` : ''}`);
        });
      } else {
        this.messageService.sendText(chatId, '❌ Не удалось добавить категорию');
      }

      // Сбрасываем состояние пользователя
      this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
      this.messageService.sendReplyMarkup(chatId, TEXT_MESSAGES.NEW_ACTION, startMenuReplyKeyboard);
    } catch (error) {
      this.messageService.sendText(chatId, `❌ Ошибка при добавлении категории: ${error instanceof Error ? error.message : String(error)}`);
      this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
      this.messageService.sendReplyMarkup(
        chatId,
        TEXT_MESSAGES.RESET_USER_STATE,
        startMenuReplyKeyboard,
      );
    }
  }

  public handleCancelTaskCategory(chatId: number): void {
    this.messageService.sendText(chatId, '❌ Добавление категории отменено');
    this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
    this.messageService.sendReplyMarkup(chatId, TEXT_MESSAGES.RESET_USER_STATE, startMenuReplyKeyboard);
  }

  public handleEditTaskCategory(chatId: number): void {
    this.messageService.sendText(chatId, '📝 Введите новое название категории:');
    this.stateManager.setUserState(chatId, STATE_STEPS.ADD_CATEGORY_NAME);
  }

  // No comments for categories in task bot

  // Accounts flow removed

  // Accounts flow removed

  // Accounts flow removed

  // Accounts flow removed

  // Transfer flow removed
}
