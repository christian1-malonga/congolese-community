from django.db import migrations, models


def keep_what_was_paid(apps, schema_editor):
    """Dues paid in $, € or £ were kept twice: in TL and as paid.  Only what was really paid stays."""
    payments = apps.get_model('core', 'MembershipPayment').objects
    payments.exclude(currency='TRY').filter(paid_amount__isnull=False).update(amount=models.F('paid_amount'))


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0010_opening_fund_no_bank_transfer'),
    ]

    operations = [
        migrations.RunPython(keep_what_was_paid, migrations.RunPython.noop),
        migrations.DeleteModel(name='ExchangeRate'),
        migrations.RemoveField(model_name='cashentry', name='exchange_rate'),
        migrations.RemoveField(model_name='membershippayment', name='exchange_rate'),
        migrations.RemoveField(model_name='membershippayment', name='paid_amount'),
        migrations.AlterField(
            model_name='membershippayment', name='amount',
            field=models.DecimalField(decimal_places=2, default=200, max_digits=10),
        ),
        migrations.AlterField(
            model_name='membershippayment', name='currency',
            field=models.CharField(choices=[('TRY', 'Livre turque (TL)'), ('USD', 'Dollar ($)'), ('EUR', 'Euro (€)'), ('GBP', 'Livre sterling (£)')], default='TRY', help_text='La monnaie dans laquelle le membre a payé : le montant n’est jamais converti.', max_length=3, verbose_name='Monnaie'),
        ),
    ]
