import { MessageService } from '@messages';
import { AbstractClassService, getAdminId, getSpreadsheetId } from '@shared';
import { GOOGLE_SHEETS_NAMES } from '@google-sheets/consts/google-sheets.consts';
import { TaskCategory, TaskFromGoogleSheet } from '@google-sheets/interfaces';

export class GoogleSheetsService implements AbstractClassService<GoogleSheetsService> {
  private static instance: GoogleSheetsService;
  private messageService: MessageService;

  private constructor() {
    this.messageService = MessageService.getInstance();
  }

  public static getInstance(): GoogleSheetsService {
    if (!GoogleSheetsService.instance) {
      GoogleSheetsService.instance = new GoogleSheetsService();
    }
    return GoogleSheetsService.instance;
  }

  public getNextTaskId(): number {
    try {
      const sheet = this.connectToGoogleSheet(GOOGLE_SHEETS_NAMES.TASKS);

      if (!sheet) {
        return 0;
      }

      const lastRow = sheet.getLastRow();

      if (lastRow <= 1) {
        return 0; // Если таблица пустая или только заголовки, начинаем с 0
      }

      // Получаем все ID из первой колонки (начиная со 2-й строки)
      const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      const ids = idColumn.map((row) => row[0]).filter((id) => id !== '' && id !== null);

      if (ids.length === 0) {
        return 0;
      }

      // Находим максимальный ID и инкрементируем
      const maxId = Math.max(...ids);
      return maxId + 1;
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Ошибка при получении следующего ID задачи: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 0;
    }
  }

  public addTask(
    taskCategory: string,
    dateOfCompletion: string,
    executorName: string,
    executorId: string,
    insteadOf: string,
    onTime: string,
    deadline: string,
    comment: string,
  ): TaskFromGoogleSheet | null {
    try {
      const sheet = this.connectToGoogleSheet(GOOGLE_SHEETS_NAMES.TASKS);
      if (!sheet) {
        return null;
      }
      const nextId = this.getNextTaskId();
      const nextRow = sheet.getLastRow() + 1;

      const rowData: [
        number,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ] = [
          nextId,
          taskCategory,
          dateOfCompletion,
          executorName,
          executorId,
          insteadOf,
          onTime,
          deadline,
          comment,
        ];

      sheet.getRange(nextRow, 1, 1, rowData.length).setValues([rowData]);

      return {
        id: String(nextId),
        taskCategory,
        dateOfCompletion,
        executorName,
        executorId,
        insteadOf,
        onTime,
        deadline,
        comment,
      };
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Ошибка при добавлении задачи: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  public getNextTaskCategoryId(): number {
    try {
      const sheet = this.connectToGoogleSheet(GOOGLE_SHEETS_NAMES.TASK_CATEGORIES);
      if (!sheet) return 0;
      const lastRow = sheet.getLastRow();
      if (lastRow <= 1) return 0;
      const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      const ids = idColumn.map((row) => row[0]).filter((id) => id !== '' && id !== null);
      if (ids.length === 0) return 0;
      const maxId = Math.max(...ids);
      return maxId + 1;
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Ошибка при получении следующего ID категории задачи: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 0;
    }
  }

  public addTaskCategory(name: string, frequency: string, emoji: string): TaskCategory | null {
    try {
      const sheet = this.connectToGoogleSheet(GOOGLE_SHEETS_NAMES.TASK_CATEGORIES);
      if (!sheet) return null;
      const nextId = this.getNextTaskCategoryId();
      const nextRow = sheet.getLastRow() + 1;
      const rowData: [number, string, string, string] = [nextId, name, frequency, emoji];
      sheet.getRange(nextRow, 1, 1, rowData.length).setValues([rowData]);
      return { id: String(nextId), name, frequency, emoji };
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Ошибка при добавлении категории задачи: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  public getAllTaskCategories(): TaskCategory[] {
    try {
      const sheet = this.connectToGoogleSheet(GOOGLE_SHEETS_NAMES.TASK_CATEGORIES);
      if (!sheet) return [];
      const lastRow = sheet.getLastRow();
      if (lastRow <= 1) return [];
      const data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
      return data
        .filter((row) => row[0] !== '' && row[0] !== null)
        .map((row) => ({
          id: String(row[0]),
          name: String(row[1]),
          frequency: String(row[2]),
          emoji: String(row[3]),
        }));
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Ошибка при получении категорий задач: ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
  }

  public getTaskCategoryById(categoryId: string): TaskCategory | null {
    try {
      const sheet = this.connectToGoogleSheet(GOOGLE_SHEETS_NAMES.TASK_CATEGORIES);
      if (!sheet) return null;
      const lastRow = sheet.getLastRow();
      if (lastRow <= 1) return null;
      const data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
      const row = data.find((r) => r[0].toString() === categoryId);
      if (!row) return null;
      return {
        id: String(row[0]),
        name: String(row[1]),
        frequency: String(row[2]),
        emoji: String(row[3]),
      };
    } catch (error) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Ошибка при получении категории задачи по ID ${categoryId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  // COMMON

  public connectToGoogleSheet(sheetName: string): GoogleAppsScript.Spreadsheet.Sheet | null {
    const spreadsheet = SpreadsheetApp.openById(getSpreadsheetId()!);
    const sheet = spreadsheet.getSheetByName(sheetName);

    if (!sheet) {
      this.messageService.sendText(
        Number(getAdminId()),
        `❌ Лист "${sheetName}" не найден в таблице`,
      );
      return null;
    }

    return sheet;
  }
}
