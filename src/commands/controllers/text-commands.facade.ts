import { confirmInlineKeyboard, startMenuReplyKeyboard } from '@commands/consts';
import { TEXT_MESSAGES } from '@commands';
import { CommandService } from '@commands/services';
import { TaskCategory } from '@google-sheets/interfaces';
import { GoogleSheetsService } from '@google-sheets/services';
import { MessageService } from '@messages/services/message.service';
import { AbstractClassService } from '@shared/abstract-class.service';
import { STATE_STEPS, StateManager } from '@state';
import { TelegramInlineKeyboardInterface } from '@telegram-api';

export class TextCommandsFacade implements AbstractClassService<TextCommandsFacade> {
  private static instance: TextCommandsFacade;
  private readonly stateManager: StateManager;
  private readonly messageService: MessageService;
  public readonly googleSheetsService: GoogleSheetsService;
  public readonly commandService: CommandService;

  private constructor() {
    this.stateManager = StateManager.getInstance();
    this.messageService = MessageService.getInstance();
    this.googleSheetsService = GoogleSheetsService.getInstance();
    this.commandService = CommandService.getInstance();
  }

  public static getInstance(): TextCommandsFacade {
    if (!TextCommandsFacade.instance) {
      TextCommandsFacade.instance = new TextCommandsFacade();
    }
    return TextCommandsFacade.instance;
  }

  public mainCommandStart(chatId: number, firstName: string): void {
    this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
    this.messageService.sendReplyMarkup(
      chatId,
      `👋 Привет, ${firstName}! Выбери действие:`,
      startMenuReplyKeyboard,
    );
  }

  public mainCommandCancel(chatId: number): void {
    this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
    this.messageService.sendReplyMarkup(
      chatId,
      TEXT_MESSAGES.RESET_USER_STATE,
      startMenuReplyKeyboard,
    );
  }

  // START COMPLETED TASK FLOW
  public mainCommandAddCompletedTaskStart(chatId: number, firstName: string, executorId: string): void {
    // 1. Выбор категории задачи
    const categories = this.googleSheetsService.getAllTaskCategories();
    if (categories.length === 0) {
      this.messageService.sendText(chatId, '❌ Категории задач отсутствуют. Сначала добавьте категорию.');
      this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
      return;
    }

    const keyboard: TelegramInlineKeyboardInterface = {
      inline_keyboard: this.commandService.createTaskCategoryInlineKeyboard(categories),
    };

    this.messageService.sendInlineKeyboard(chatId, `☝️ ${firstName}! Выбери категорию задачи:`, keyboard);
    // Храним базовые данные исполнителя
    this.stateManager.setUserState(chatId, STATE_STEPS.ADD_TRANSACTION_CATEGORY_TYPE, {
      executorId,
      executorName: firstName,
    });
  }

  // START TASK CATEGORY CREATION
  public mainCommandAddTaskCategoryStart(chatId: number): void {
    this.stateManager.setUserState(chatId, STATE_STEPS.ADD_CATEGORY_NAME);
    this.messageService.sendText(chatId, `📝 Введи название категории задачи:`);
  }

  // No accounts in task bot

  public noSuchCommandFound(chatId: number, text: string): void {
    const trimmedText = text.trim();
    this.messageService.sendText(chatId, `❌ Неизвестная команда: "${trimmedText}"`);
    this.stateManager.setUserState(chatId, STATE_STEPS.DEFAULT);
    this.messageService.sendReplyMarkup(
      chatId,
      TEXT_MESSAGES.RESET_USER_STATE,
      startMenuReplyKeyboard,
    );
  }

  // No accounts/choose account flow

  public handleAddTaskDeadline(chatId: number, text: string): void {
    const deadline = text.trim();
    this.stateManager.updateUserStateData(chatId, { deadline });
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_TRANSACTION_COMMENT);
    this.messageService.sendText(chatId, `💬 Введите комментарий к задаче (или '-' чтобы оставить пустым):`);
  }

  public handleAddTaskComment(chatId: number, text: string): void {
    const trimmedText = text.trim();
    const comment = trimmedText === '-' ? '' : trimmedText;
    this.stateManager.updateUserStateData(chatId, { comment });

    const data = this.stateManager.getUserState(chatId)?.data as {
      taskCategory: TaskCategory;
      executorName: string;
      executorId: string;
      insteadOf?: string;
      deadline?: string;
    };

    const categoryName = data?.taskCategory?.name ?? '';
    const deadline = data?.deadline ?? '';

    this.messageService.sendInlineKeyboard(
      chatId,
      `✅ Проверьте данные: \nКатегория: ${categoryName} \nДедлайн: ${deadline || 'не указан'} \n${comment.length > 0 ? `Комментарий: ${comment}` : ''}`,
      confirmInlineKeyboard,
    );
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_TRANSACTION_CONFIRM);
  }

  // numeric extraction no longer needed

  public handleAddCategoryName(chatId: number, text: string): void {
    // Тримим текст перед обработкой
    const cleanName = text.trim();

    if (!cleanName) {
      this.messageService.sendText(
        chatId,
        '❌ Название категории не может быть пустым. Попробуй еще раз.',
      );
      return;
    }

    if (cleanName.length > 50) {
      this.messageService.sendText(
        chatId,
        '❌ Название категории слишком длинное. Максимум 50 символов.',
      );
      return;
    }

    this.stateManager.updateUserStateData(chatId, { categoryName: cleanName });
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_CATEGORY_TYPE);
    this.messageService.sendText(chatId, `⏱ Введи частоту (в миллисекундах) или '-' если нет дедлайна:`);
  }

  // Accounts flow removed

  // Accounts flow removed

  // Accounts flow removed

  // Accounts flow removed

  public handleAddCategoryEmoji(chatId: number, text: string): void {
    // Тримим текст перед обработкой
    const cleanEmoji = text.trim();

    if (!cleanEmoji) {
      this.messageService.sendText(
        chatId,
        '❌ Эмодзи не может быть пустым. Попробуй еще раз, например: "💰" или "🍕"',
      );
      return;
    }

    this.stateManager.updateUserStateData(chatId, { categoryEmoji: cleanEmoji });
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_CATEGORY_CONFIRM);

    const currentUserState = this.stateManager.getUserState(chatId);
    const data = currentUserState?.data;

    const { categoryName, categoryFrequency, categoryEmoji } = data as {
      categoryName: string;
      categoryFrequency: string;
      categoryEmoji: string;
    };

    this.messageService.sendInlineKeyboard(
      chatId,
      `✅ Проверьте данные категории: \nНазвание: ${categoryName} \nЧастота: ${categoryFrequency || 'не задана'} \nЭмодзи: ${categoryEmoji}`,
      confirmInlineKeyboard,
    );
  }

  public handleAddCategoryFrequency(chatId: number, text: string): void {
    const cleaned = text.trim();
    const frequency = cleaned === '-' ? '' : cleaned;
    // Можно валидировать как число миллисекунд, но оставим свободный ввод согласно постановке
    this.stateManager.updateUserStateData(chatId, { categoryFrequency: frequency });
    this.stateManager.updateUserStateStep(chatId, STATE_STEPS.ADD_CATEGORY_EMOJI);
    this.messageService.sendText(chatId, `📝 Введи эмодзи для категории:`);
  }

  public mainCommandTaskCategories(chatId: number): void {
    try {
      const categories = this.googleSheetsService.getAllTaskCategories();
      if (categories.length === 0) {
        this.messageService.sendText(chatId, '❌ Категории не найдены. Сначала добавьте категории.');
        return;
      }
      let message = '📝 Список категорий задач:\n\n';
      categories.forEach((c) => {
        message += `${c.emoji} ${c.name} ${c.frequency ? `(каждые ${c.frequency} мс)` : ''}\n`;
      });
      this.messageService.sendText(chatId, message);
    } catch (error) {
      this.messageService.sendText(
        chatId,
        `❌ Ошибка при получении списка категорий задач: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
