import { Pipe, PipeTransform, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LocalizationService } from '@abp/ng.core';

@Pipe({
  name: 'localizedDate',
  standalone: true
})
export class LocalizedDatePipe implements PipeTransform {
  private localizationService = inject(LocalizationService);
  private datePipe = new DatePipe('en'); // Default, will be updated

  transform(value: any, format: string = 'short'): string | null {
    if (!value) {
      return null;
    }

    // Get current locale from ABP
    const currentLang = this.localizationService.currentLang || 'en';
    
    // Map ABP language codes to Angular locale codes
    const localeMap: { [key: string]: string } = {
      'en': 'en',
      'vi': 'vi',
      'en-GB': 'en-GB',
      'zh-Hans': 'zh-Hans',
      'zh-Hant': 'zh-Hant',
    };
    
    const locale = localeMap[currentLang] || 'en';
    
    // Create new DatePipe with current locale
    const pipe = new DatePipe(locale);
    return pipe.transform(value, format);
  }
}
