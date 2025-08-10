import { StateManager, STATE_STEPS } from '@state';
import { MessageService } from '@messages';
import { GoogleSheetsService } from '@google-sheets';
import { Message } from '@telegram-api';
import { AbstractClassService } from '@shared';
import { USERS_ID, MAIN_COMMANDS, TEXT_COMMANDS } from '@commands';
import { TextCommandsFacade } from './text-commands.facade';

export class TextCommandsController implements AbstractClassService<TextCommandsController> {
  private static instance: TextCommandsController;
  private readonly stateManager: StateManager;
  private readonly messageService: MessageService;
  public readonly googleSheetsService: GoogleSheetsService;
  public readonly textCommandsFacade: TextCommandsFacade;

  private constructor() {
    this.stateManager = StateManager.getInstance();
    this.messageService = MessageService.getInstance();
    this.googleSheetsService = GoogleSheetsService.getInstance();
    this.textCommandsFacade = TextCommandsFacade.getInstance();
  }

  public static getInstance(): TextCommandsController {
    if (!TextCommandsController.instance) {
      TextCommandsController.instance = new TextCommandsController();
    }
    return TextCommandsController.instance;
  }

  public handleTextCommand(message: Message): void {
    const chatId = message.chat.id;
    const text = message.text;
    const firstName = message.from?.first_name || 'Пользователь';

    if (!USERS_ID.includes(chatId)) {
      this.messageService.sendText(chatId, 'У вас нет доступа к этому боту');
      return;
    }

    // Если нет текста, выходим
    if (!text) {
      return;
    }

    switch (text) {
      case MAIN_COMMANDS.START:
        this.textCommandsFacade.mainCommandStart(chatId, firstName);
        break;

      case MAIN_COMMANDS.ADDTASKCATEGORY:
      case TEXT_COMMANDS.ADDTASKCATEGORY:
        this.textCommandsFacade.mainCommandAddTaskCategoryStart(chatId);
        break;

      case MAIN_COMMANDS.ADDCOMPLETEDTASK:
      case TEXT_COMMANDS.ADDCOMPLETEDTASK:
        this.textCommandsFacade.mainCommandAddCompletedTaskStart(chatId, firstName, message.from?.id?.toString() || String(chatId));
        break;

      case MAIN_COMMANDS.CANCEL:
      case TEXT_COMMANDS.CANCEL:
        this.textCommandsFacade.mainCommandCancel(chatId);
        break;

      default:
        // Для других сообщений, которые приходят и должны быть обработаны в зависимости от текущего стейт степа
        const currentUserState = this.stateManager.getUserState(chatId);

        switch (currentUserState?.step) {
          case STATE_STEPS.DEFAULT:
            // Падение на главное меню
            this.textCommandsFacade.noSuchCommandFound(chatId, text);
            break;

          case STATE_STEPS.ADD_TRANSACTION_AMOUNT:
            // Используем этот степ для ввода дедлайна вручную
            this.textCommandsFacade.handleAddTaskDeadline(chatId, text);
            break;

          case STATE_STEPS.ADD_TRANSACTION_COMMENT:
            this.textCommandsFacade.handleAddTaskComment(chatId, text);
            break;

          case STATE_STEPS.ADD_CATEGORY_NAME:
            this.textCommandsFacade.handleAddCategoryName(chatId, text);
            break;

          case STATE_STEPS.ADD_CATEGORY_TYPE:
            // Переиспользуем как ввод частоты (ms)
            this.textCommandsFacade.handleAddCategoryFrequency(chatId, text);
            break;

          case STATE_STEPS.ADD_CATEGORY_EMOJI:
            this.textCommandsFacade.handleAddCategoryEmoji(chatId, text);
            break;

          default:
            this.textCommandsFacade.noSuchCommandFound(chatId, text);
            break;
        }
    }
  }
}
